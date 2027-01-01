<div dir="rtl">

# 8. Monitoring

## المعلومة بتوصل إزاي

1. كل service فيها صفحة `/metrics` (الكود: `src/metrics.js`).
2. الـ **ServiceMonitor** بيقول لـ Prometheus فين الصفحة دي.
3. Prometheus **هو اللي بييجي ياخدها** كل 30 ثانية، ويحفظها 7 أيام.
4. Grafana بيسأل Prometheus ويرسم.
5. لو قاعدة في `alerts.yaml` اتحققت، Alertmanager بيظهرها.

## RED: التلات أرقام المهمة لأي service

| | السؤال | الـ query |
|---|---|---|
| **R**ate | كام طلب في الثانية؟ | `rate(http_request_duration_seconds_count[5m])` |
| **E**rrors | نسبة الفشل؟ | نفسها مع `status=~"5.."` |
| **D**uration | بتاخد وقت قد إيه؟ | `histogram_quantile(0.95, ...)` |

**ليه p95 مش المتوسط؟** لو 95 طلب خدوا 10ms و 5 خدوا 10 ثواني، المتوسط نص ثانية وشكله مقبول. بس 5% من الناس قاعدة مستنية 10 ثواني.

## غلطة الـ cardinality

في `metrics.js` بنسجل الـ route كده `/api/cart/update/:productId`، مش الـ URL الحقيقي. لو سجلنا الـ ID، كل منتج هيعمل series جديدة، و Prometheus ميموريه هتخلص.

## افتح Grafana

</div>

```bash
kubectl port-forward -n monitoring svc/monitoring-grafana 3001:80
kubectl get secret grafana-admin -n monitoring -o jsonpath='{.data.admin-password}' | base64 -d
# http://localhost:3001   user: admin   dashboard: Shop services
```

<div dir="rtl">

## جرب بنفسك

</div>

```bash
# Make traffic, then watch the dashboard
while true; do curl -s -o /dev/null http://<address>/api/products; done

# Break something on purpose: the alert needs about two minutes.
# Argo CD would bring the pods back, so pause the two apps first (root manages cart-service).
for app in root cart-service; do
  kubectl patch application $app -n argocd --type merge -p '{"spec":{"syncPolicy":{"automated":null}}}'
done
kubectl delete hpa cart-service -n shop
kubectl scale deploy/cart-service -n shop --replicas=0
kubectl port-forward -n monitoring svc/monitoring-kube-prometheus-prometheus 9090:9090
# http://localhost:9090/alerts

# Put everything back
scripts/install-argocd.sh
```

<div dir="rtl">

**فكّر:** ليه `ServiceDown` بيسأل Kubernetes عن عدد الـ pods، مش Prometheus عن `up == 0`؟ لأن لو الـ pods بقت صفر، مفيش `up` أصلًا تقارنه. "مفيش قيمة" غير "القيمة صفر"، والـ alert كان هيسكت وقت ما تحتاجه.

## الـ alerts لسه مش بتتبعت

بتظهر في الصفحة بس. عشان توصلك على Slack أو email، ضيف receiver في `envs/dev/monitoring-stack.yaml`.

## أسئلة انترفيو

- **Metrics ولا logs ولا traces؟** الـ metrics بتقول "في مشكلة"، والـ traces "فين"، والـ logs "ليه".
- **Prometheus بيسحب ليه مش الـ services اللي بتبعت؟** لو مجاوبتش، ده لوحده معلومة إنها واقعة.

</div>
