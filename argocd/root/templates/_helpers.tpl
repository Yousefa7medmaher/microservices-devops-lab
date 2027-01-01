{{/* The parts that every Application has. Call with (dict "root" $ "name" ... "wave" ... "namespace" ...) */}}
{{- define "app.head" -}}
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: {{ .name }}
  namespace: argocd
  annotations:
    argocd.argoproj.io/sync-wave: {{ .wave | quote }} # lower numbers go first
  finalizers: [resources-finalizer.argocd.argoproj.io] # deleting the app deletes what it made
spec:
  project: default
  destination:
    server: https://kubernetes.default.svc
    namespace: {{ .namespace }}
  syncPolicy:
    automated:
      prune: true # removed from Git = removed from the cluster
      selfHeal: true # changed by hand = changed back
    syncOptions: [CreateNamespace=true, ServerSideApply=true]
    retry:
      limit: 10
      backoff: { duration: 15s, factor: 2, maxDuration: 3m }
{{- end }}
