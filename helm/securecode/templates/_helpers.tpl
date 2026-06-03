{{/* Chart helper templates */}}
{{- define "securecode.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "securecode.fullname" -}}
{{- printf "%s" (include "securecode.name" .) -}}
{{- end -}}
