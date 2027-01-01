{{- define "ms.selector" -}}
app.kubernetes.io/name: {{ .Release.Name }}
{{- end }}

{{- define "ms.labels" -}}
{{ include "ms.selector" . }}
app.kubernetes.io/part-of: shop
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/version: {{ .Values.image.tag | quote }}
{{- end }}
