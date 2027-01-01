<div dir="rtl">

# 10. لما حاجة تقع

ابدأ دايمًا بالترتيب ده:

</div>

```bash
kubectl get applications -n argocd          # which app is not Healthy?
kubectl get pods -n shop                    # what state is the pod in?
kubectl describe pod <pod> -n shop          # read the Events at the bottom
kubectl logs <pod> -n shop --previous       # why did the last one die?
```

<div dir="rtl">

| اللي شايفه | معناه غالبًا | تعمل إيه |
|---|---|---|
| `ImagePullBackOff` | الـ tag مش موجود في ECR | شغّل CI الـ service. قارن الـ tag في `envs/dev` |
| `CrashLoopBackOff` | الـ app بتقع وهي بتقوم | `logs --previous`. غالبًا الداتابيز أو متغير ناقص |
| `Pending` | مفيش node فيها مكان، أو الـ disk مستني | `describe pod`، وبعدها `kubectl get pvc -n shop` |
| `CreateContainerConfigError` | الـ Secret مش موجود | `kubectl get externalsecret -A` |
| `OOMKilled` | عدّى الـ memory limit | زوّد `resources.limits.memory` |
| الـ pod شغال بس `0/1` | الـ readiness بيفشل | الداتابيز مش موصولة |
| الـ Ingress من غير ADDRESS | الـ controller مش قادر يعمل load balancer | `kubectl logs -n kube-system deploy/aws-load-balancer-controller` |
| الموقع بيرجع 503 | مفيش pod جاهز ورا الـ path ده | `kubectl get endpointslices -n shop` |
| الـ push لـ ECR بيقول `Not authorized to perform sts:AssumeRoleWithWebIdentity` | الـ repo أو الـ environment مش في الـ trust policy | راجع `app_repositories` |
| `kubectl` بيقول `Unauthorized` | الـ IAM بتاعك مالوش access entry | ضيفه في `ADMIN_PRINCIPAL_ARNS` واعمل apply |
| `terraform` بيقول state locked | run اتقطع في النص | اتأكد إن مفيش run شغال، وبعدها `terraform force-unlock <id>` |

## تمرين

خلي حد يكسر حاجة من دول من غير ما يقولك، ودور عليها بالأوامر اللي فوق بس. ده أقرب حاجة لشغل الـ on-call.

</div>

```bash
# Ideas: a wrong tag, a wrong port, a memory limit of 20Mi
git checkout -b break-it
```

<div dir="rtl">

</div>
