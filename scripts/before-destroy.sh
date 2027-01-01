#!/usr/bin/env bash
# Terraform does not know about the load balancer and the disks: controllers in
# the cluster made them. Remove them first, or they block the VPC from being
# deleted and keep costing money.
set -euo pipefail

if kubectl get namespace argocd >/dev/null 2>&1; then
  # Stop Argo CD from putting things back
  kubectl -n argocd scale statefulset argocd-application-controller --replicas=0
  kubectl -n argocd scale deployment argocd-applicationset-controller --replicas=0 || true
fi

# The controller deletes the load balancer, then lets go of the Ingress
kubectl delete ingress --all -n shop --ignore-not-found --timeout=5m

for namespace in shop monitoring; do
  # Operators would start the pods again, so the Prometheus objects go first
  kubectl delete prometheus,alertmanager --all -n "$namespace" --ignore-not-found --timeout=3m 2>/dev/null || true
  kubectl delete statefulset,deployment --all -n "$namespace" --ignore-not-found --timeout=3m
  kubectl delete pvc --all -n "$namespace" --ignore-not-found --timeout=5m
done

echo "Waiting for the disks to be deleted"
for _ in $(seq 30); do
  [ -z "$(kubectl get pv -o name)" ] && exit 0
  sleep 10
done
echo "Some disks are still there:" >&2
kubectl get pv >&2
exit 1
