<div dir="rtl">

# 1. الصورة الكبيرة

## الطلب بيمشي إزاي

</div>

```mermaid
flowchart LR
  B[Browser] --> ALB[AWS Load Balancer]
  ALB -->|"/"| F[frontend]
  ALB -->|"/api"| A[auth]
  ALB -->|"/api/products"| P[product]
  ALB -->|"/api/cart"| C[cart]
  ALB -->|"/api/orders"| O[order]
  P & C & O -.->|verify token| A
  C -->|check stock| P
  O -->|read cart| C
  O -->|take stock| P
  A --> MA[(Mongo)]
  P --> MP[(Mongo)] & R[(Redis)]
  C --> MC[(Mongo)]
  O --> MO[(Mongo)]
```

<div dir="rtl">

المتصفح شايف **عنوان واحد بس**. الـ load balancer بيبص على أول الـ path ويبعت الطلب للـ service الصح. ده اسمه **path-based routing**.

## الكود متقسم فين

| الـ repo | فيه إيه |
|---|---|
| `auth-service` و `product-service` و `cart-service` و `order-service` | كود كل service والـ Dockerfile والـ tests |
| `microservices-devops-lab` | الـ frontend، و Docker Compose، واختبار الشراء الكامل |
| `microservices-infra` (ده) | كل حاجة بتشغّل الكود: Terraform و Helm و Argo CD |
| `reusable-workflows` | خطوات الـ CI المشتركة |

**ليه الـ infra في repo لوحده؟** عشان Argo CD بيراقبه. لو كان مع الكود، كل تعديل في الكود هيصحّي Argo CD، والـ pipeline اللي بتكتب الـ tag هتشغّل نفسها تاني. وكمان اللي يقدر يعدل كود مش لازم يقدر يعدل production.

## مين بيعمل إيه

| الأداة | شغلتها | السؤال اللي بتجاوب عليه |
|---|---|---|
| Terraform | بيبني على AWS | "الـ cluster موجود؟" |
| Helm | بيكتب ملفات Kubernetes | "شكل الـ service إيه؟" |
| Argo CD | بيطبق اللي في Git | "اللي شغال = اللي مكتوب؟" |
| GitHub Actions | بيختبر ويبني الـ image | "الكود ده سليم؟" |
| Prometheus و Grafana | بيراقبوا | "الناس مبسوطة دلوقتي؟" |

## أسئلة انترفيو

- **ليه microservices مش monolith؟** كل service بتتنشر وتكبر لوحدها. التمن: الشبكة ممكن تقع في النص، ومفيش transaction واحدة على كل الداتابيز. لمشروع صغير الـ monolith أسهل، وقول كده بصراحة.
- **ليه database لكل service؟** لو اتنين بيقروا نفس الجدول، مش هتقدر تغيّر واحدة من غير ما تكسر التانية.

</div>
