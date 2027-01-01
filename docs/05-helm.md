<div dir="rtl">

# 5. Helm

## ليه؟

الـ `k8s/` القديم كان فيه حوالي 30 ملف شبه بعض، والأسماء اختلفت مع الوقت: الـ cart كان بينادي `auth-service:5000`، والـ Service الحقيقي اسمه `auth-svc-clusterip`. يعني مكانش هيشتغل. واتنين NodePort كان ليهم نفس الرقم.

دلوقتي **chart واحد** (`charts/microservice`) للخمسة، وكل service ليها ملف صغير باللي بيختلف:

</div>

```yaml
# envs/dev/cart-service.yaml
port: 3003
env:
  AUTH_SERVICE_URL: http://auth-service:5000
ingress:
  path: /api/cart
  order: 20
```

<div dir="rtl">

## الـ chart بيعمل إيه

| الـ object | ليه |
|---|---|
| Deployment | بيشغّل الـ pods. `maxUnavailable: 0` = الجديد يبقى جاهز قبل ما القديم يمشي |
| Service | اسم ثابت قدام pods بتتغير |
| Ingress | الـ path اللي من برّه |
| HorizontalPodAutoscaler | يزوّد pods لما الـ CPU يعدي 70% |
| PodDisruptionBudget | وقت تحديث الـ nodes، ميقفلش كله مرة واحدة |
| ServiceMonitor | بيقول لـ Prometheus يقرا `/metrics` |
| ExternalSecret | بيجيب الأسرار من AWS |

## تفاصيل تستاهل تتفهم

- **requests و limits:** الـ request محجوز وبيحدد الـ pod يتحط فين. الـ limit هو السقف. الميموري لو عدّت الـ limit الـ pod بيتقتل (**OOMKilled**)، والـ CPU بس بيبطأ. عشان كده مفيش CPU limit.
- **`preStop: sleep 10`:** الـ load balancer بياخد ثواني لحد ما يعرف إن الـ pod ماشي. بنستنى عشان محدش يتقطع.
- **MongoDB بـ StatefulSet:** نفس الاسم ونفس الـ disk بعد الـ restart.
- **ليه replica واحدة لـ MongoDB؟** القديم كان 3 للـ cart من غير replica set. يعني 3 databases مختلفين، وسلتك تظهر وتختفي. في production استخدم MongoDB Atlas أو DocumentDB.

## جرب بنفسك

</div>

```bash
# See exactly what would reach Kubernetes
helm template cart-service charts/microservice \
  -f envs/dev/common.yaml -f envs/dev/cart-service.yaml --set image.tag=test
```

<div dir="rtl">

ضيف `--set autoscaling.enabled=false` وشغّله تاني، وشوف إيه اختفى وإيه ظهر في الـ Deployment.

## أسئلة انترفيو

- **Helm ولا Kustomize؟** Helm قوالب فيها متغيرات وشروط. Kustomize ملفات عادية وفوقها تعديلات. هنا خمس services بنفس الشكل، فالقالب أنسب.
- **Deployment ولا StatefulSet؟** الـ pods زي بعض وتتبدل؟ Deployment. كل واحد ليه اسم و disk؟ StatefulSet.

</div>
