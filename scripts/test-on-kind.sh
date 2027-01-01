#!/usr/bin/env bash
# Puts the whole shop on a kind cluster with the same charts that EKS gets,
# then buys something and checks that Prometheus saw it.
# Usage: scripts/test-on-kind.sh <path to microservices-devops-lab>
set -euo pipefail
app=$(realpath "$1")
cd "$(dirname "$0")/.."

declare -A source=(
  [auth-service]=auth-service [product-service]=products-service
  [cart-service]=cart-service [order-service]=order-service [frontend]=frontend
)

echo "--- Images"
for service in "${!source[@]}"; do
  docker build -q -t "$service:ci" "$app/${source[$service]}"
  kind load docker-image "$service:ci" --name shop
done

echo "--- Monitoring"
kubectl create namespace monitoring
kubectl create secret generic grafana-admin -n monitoring --from-literal=admin-user=admin --from-literal=admin-password=ci-only
version=$(sed -n 's/.*monitoringStack: //p' argocd/root/values.yaml)
helm install monitoring kube-prometheus-stack --repo https://prometheus-community.github.io/helm-charts \
  --version "$version" -n monitoring -f envs/dev/monitoring-stack.yaml \
  --set prometheus.prometheusSpec.storageSpec=null --wait --timeout 10m
helm install monitoring-config charts/monitoring -n monitoring

echo "--- Ingress controller (plays the part of the AWS load balancer)"
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.15.1/deploy/static/provider/kind/deploy.yaml
kubectl label node --all ingress-ready=true --overwrite
kubectl rollout status -n ingress-nginx deploy/ingress-nginx-controller --timeout=5m

echo "--- Secrets (on AWS these come from Secrets Manager)"
kubectl create namespace shop
secret() { kubectl create secret generic "$1" -n shop "${@:2}"; }
uri() { echo "mongodb://root:ci-only@mongo-$1:27017/$1?authSource=admin"; }
for db in auth product cart order; do
  secret "mongo-$db" --from-literal=MONGO_INITDB_ROOT_USERNAME=root --from-literal=MONGO_INITDB_ROOT_PASSWORD=ci-only
done
secret auth-service --from-literal=MONGO_URI="$(uri auth)" --from-literal=JWT_SECRET=ci-only \
  --from-literal=ADMIN_EMAIL=admin@shop.local --from-literal=ADMIN_PASSWORD=ci-admin
secret product-service --from-literal=MONGO_URI="$(uri product)" --from-literal=INTERNAL_SERVICE_KEY=ci-only
secret cart-service --from-literal=MONGODB_URI="$(uri cart)"
secret order-service --from-literal=MONGODB_URI="$(uri order)" --from-literal=INTERNAL_SERVICE_KEY=ci-only

echo "--- Databases"
for db in auth product cart order; do
  helm install "mongo-$db" charts/mongodb -n shop -f envs/ci/mongodb.yaml --set secret.name="mongo-$db"
done
helm install redis charts/redis -n shop
for db in auth product cart order; do kubectl rollout status -n shop "statefulset/mongo-$db" --timeout=5m; done

echo "--- Services"
for service in "${!source[@]}"; do
  helm install "$service" charts/microservice -n shop \
    -f envs/dev/common.yaml -f "envs/dev/$service.yaml" -f envs/ci/common.yaml
done
for service in "${!source[@]}"; do kubectl rollout status -n shop "deploy/$service" --timeout=5m; done

echo "--- Buy something through the Ingress"
kubectl port-forward -n ingress-nginx svc/ingress-nginx-controller 8080:80 >/dev/null &
kubectl port-forward -n monitoring svc/monitoring-kube-prometheus-prometheus 9090:9090 >/dev/null &
trap 'kill $(jobs -p)' EXIT
timeout 60 bash -c 'until curl -sf localhost:8080/ | grep -q Dukkan; do sleep 2; done'
BASE_URL=http://localhost:8080 ADMIN_EMAIL=admin@shop.local ADMIN_PASSWORD=ci-admin node "$app/scripts/e2e.mjs"

echo "--- Prometheus saw the traffic"
query='count(count by (service) (http_request_duration_seconds_count{namespace="shop"}))'
for _ in $(seq 30); do
  seen=$(curl -s localhost:9090/api/v1/query --data-urlencode "query=$query" | jq -r '.data.result[0].value[1] // 0')
  [ "$seen" = 4 ] && break
  sleep 5
done
echo "Services with metrics: $seen of 4"
[ "$seen" = 4 ]
curl -s localhost:9090/api/v1/rules | jq -e '[.data.groups[].rules[].name] | index("ServiceDown")' >/dev/null
echo "Alert rules are loaded"
