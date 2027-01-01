<div dir="rtl">

# 6. GitOps و Argo CD

## الفكرة

**Git هو الحقيقة.** عايز تغيّر حاجة في الـ cluster؟ غيّرها في Git. Argo CD بيقارن كل شوية ويطبق الفرق.

| الطريقة القديمة (push) | GitOps (pull) |
|---|---|
| الـ CI معاه مفتاح الـ cluster ويعمل `kubectl apply` | الـ CI بيكتب في Git بس |
| حد غيّر حاجة بإيده ومحدش عرف | Argo CD بيرجّعها (**selfHeal**) |
| الرجوع لنسخة قديمة = أوامر وتوتر | `git revert` |

## App of apps

إحنا بنعمل application واحدة بإيدنا اسمها `root`. هي اللي بتعمل الباقي من `argocd/root/templates`.

الترتيب بـ **sync waves**:

| Wave | إيه | ليه الترتيب ده |
|---|---|---|
| 0 | الـ load balancer controller و External Secrets | الباقي محتاجهم |
| 1 | نوع الـ disk والـ secret store | الداتابيز محتاجة disk وباسورد |
| 2 | Prometheus و Grafana | بيعرّفوا نوع اسمه ServiceMonitor |
| 3 | الداتابيز و Redis والـ dashboard | الـ services محتاجاهم |
| 4 | الـ services والـ frontend | آخر حاجة |

**تفصيلة بتوقّع ناس كتير:** Argo CD مش بيستنى بين الـ applications إلا لو قلتله يعرف الـ health بتاعها إزاي. ده اللي في `argocd/install-values.yaml`.

## افتح الواجهة

</div>

```bash
kubectl port-forward -n argocd svc/argocd-server 8081:443
kubectl get secret argocd-initial-admin-secret -n argocd -o jsonpath='{.data.password}' | base64 -d
# https://localhost:8081   user: admin
```

<div dir="rtl">

الواجهة مش مفتوحة على الإنترنت عن قصد. اللي يدخلها يتحكم في الـ cluster كله.

## جرب بنفسك

</div>

```bash
# 1. Change something by hand, and watch Argo CD undo it
kubectl delete service cart-service -n shop
kubectl get service cart-service -n shop -w

# 2. Roll back the way GitOps does
git log --oneline envs/dev/cart-service.yaml
git revert <commit> && git push
```

<div dir="rtl">

## أسئلة انترفيو

- **prune و selfHeal؟** prune: اتشال من Git يتشال من الـ cluster. selfHeal: اتغير بالإيد يرجع.
- **OutOfSync ولا Degraded؟** الأولى: الـ cluster مختلف عن Git. التانية: متطابق بس مش شغال كويس.

</div>
