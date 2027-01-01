#!/usr/bin/env bash
# Installs Argo CD and gives it the root application. From then on Git decides
# what runs. Safe to run again. Needs: terraform outputs, kubectl access, helm.
set -euo pipefail
cd "$(dirname "$0")/.."

ARGOCD_CHART=10.21.2
out() { terraform -chdir=terraform output -raw "$1"; }

helm upgrade --install argocd argo-cd \
  --repo https://argoproj.github.io/argo-helm --version "$ARGOCD_CHART" \
  --namespace argocd --create-namespace \
  --values argocd/install-values.yaml --wait --timeout 10m

kubectl apply -f - <<YAML
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: root
  namespace: argocd
  finalizers: [resources-finalizer.argocd.argoproj.io]
spec:
  project: default
  destination: { server: https://kubernetes.default.svc, namespace: argocd }
  source:
    repoURL: ${REPO_URL:-https://github.com/Yousefa7medmaher/microservices-infra}
    targetRevision: main
    path: argocd/root
    helm:
      parameters:
        - { name: clusterName, value: "$(out cluster_name)" }
        - { name: region, value: "$(out region)" }
        - { name: vpcId, value: "$(out vpc_id)" }
        - { name: imageRegistry, value: "$(out image_registry)" }
        - { name: secretsPrefix, value: "$(out secrets_prefix)" }
  syncPolicy:
    automated: { prune: true, selfHeal: true }
    retry: { limit: 10, backoff: { duration: 15s, factor: 2, maxDuration: 3m } }
YAML
echo "Argo CD is installed. Watch it with: kubectl get applications -n argocd -w"
