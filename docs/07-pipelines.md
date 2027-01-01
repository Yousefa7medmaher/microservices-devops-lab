<div dir="rtl">

# 7. الـ pipelines

## من الـ commit للـ pod

</div>

```mermaid
flowchart LR
  C[git push] --> T[lint + test]
  C --> S[secret scan]
  T & S --> B[build image] --> V[Trivy scan] --> E[push to ECR]
  E --> G[write the tag in microservices-infra] --> A[Argo CD] --> P[new pods]
```

<div dir="rtl">

- **في الـ pull request:** بيختبر ويبني ويفحص، ومش بيرفع ولا ينشر.
- **في الـ main branch:** بيكمّل لحد النشر. بس لو متغير `AWS_ROLE_ARN` موجود، فالـ CI شغال حتى من غير AWS.

## ليه الـ tag هو الـ commit SHA مش `latest`؟

`latest` مش بيقولك إيه اللي شغال، و Argo CD مش هيشوف فرق لأن النص متغيرش. الـ SHA بيوصلك للكود بالظبط، والرجوع سهل.

## الـ token بتاع الـ infra repo

الـ `GITHUB_TOKEN` العادي بيكتب في الـ repo بتاعه بس. عشان كده لازم fine-grained token اسمه `INFRA_REPO_TOKEN`، على `microservices-infra` بس، وصلاحية Contents: write بس.

## الـ workflows في الـ repo ده

| الملف | بيشتغل إمتى | بيعمل إيه |
|---|---|---|
| `ci.yml` | كل push | بيراجع Terraform والـ charts، وبعدين بيشغّل **المتجر كله** على cluster صغير (kind) ويشتري منه |
| `terraform.yml` | بإيدك بس | plan أو apply أو destroy |

اختبار الـ kind (`scripts/test-on-kind.sh`) بيستخدم نفس الـ charts بتاعت EKS. فلو في غلطة في chart بتبان قبل ما تدفع فلوس في AWS.

**مش بيختبر إيه؟** الحاجات الخاصة بـ AWS: الـ load balancer و Secrets Manager والـ EBS disks. دي بتتجرب في أول apply.

## أسئلة انترفيو

- **CI ولا CD؟** CI: كل تغيير يتختبر ويتجمع بسرعة. Continuous Delivery: جاهز يتنشر بضغطة. Continuous Deployment: بيتنشر لوحده.
- **لو الـ tests نجحت والـ image فيها ثغرة؟** الـ pipeline بتقف. الفحص بيوقف على critical اللي ليها حل بس، عشان متقفش على حاجة مالهاش إصلاح.

</div>
