#!/usr/bin/env bash
# Renders every chart the way Argo CD does and checks the result against the
# Kubernetes schemas, including the custom types (ServiceMonitor, Application).
set -euo pipefail
cd "$(dirname "$0")/.."

check() {
  kubeconform -strict -summary \
    -schema-location default \
    -schema-location 'https://raw.githubusercontent.com/datreeio/CRDs-catalog/main/{{.Group}}/{{.ResourceKind}}_{{.ResourceAPIVersion}}.json'
}

helm lint --quiet charts/microservice --set image.tag=x
for chart in charts/mongodb charts/redis charts/platform charts/monitoring argocd/root; do
  helm lint --quiet "$chart" --set secret.name=x
done

for service in auth-service product-service cart-service order-service frontend; do
  echo "== $service"
  helm template "$service" charts/microservice -n shop --set image.registry=registry.example \
    -f envs/dev/common.yaml -f "envs/dev/$service.yaml" | check
done
for chart in mongodb redis platform monitoring; do
  echo "== $chart"
  helm template "$chart" "charts/$chart" --set secret.name=x --set secret.awsKey=x | check
done

echo "== argocd root"
helm template root argocd/root --set clusterName=c,region=r,vpcId=v,imageRegistry=i,secretsPrefix=s | check

echo "== kube-prometheus-stack with our values"
version=$(sed -n 's/.*monitoringStack: //p' argocd/root/values.yaml)
helm template monitoring kube-prometheus-stack --repo https://prometheus-community.github.io/helm-charts \
  --version "$version" -n monitoring -f envs/dev/monitoring-stack.yaml > /dev/null && echo ok
