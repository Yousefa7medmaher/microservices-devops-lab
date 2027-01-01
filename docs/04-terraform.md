<div dir="rtl">

# 4. Terraform

Terraform بتكتبله **اللي عايزه**، وهو بيقارنه باللي موجود ويعمل الفرق.

## الشبكة (`modules/network`)

</div>

```text
VPC 10.20.0.0/16
├── public  subnets (2 zones)  → load balancer, NAT gateway
└── private subnets (2 zones)  → the nodes and the pods
```

<div dir="rtl">

- **الـ nodes في private:** محدش من الإنترنت يوصلهم مباشرة. الدخول من الـ load balancer بس.
- **الـ NAT gateway:** بيخلي الـ private يطلع للإنترنت (ينزّل images)، ومحدش يدخل منه.
- **الـ tags زي `kubernetes.io/role/elb`:** من غيرها الـ load balancer مش هيعرف يتحط فين. من أشهر أسباب "الـ Ingress مالوش address".
- **الـ subnets كبيرة:** في EKS كل pod بياخد IP حقيقي من الـ VPC.

## الـ cluster (`modules/eks`)

- **الـ control plane** AWS بتشغّله. **الـ nodes** أجهزة EC2 عندك.
- **ترتيب الـ add-ons:** الـ `vpc-cni` قبل الـ nodes، لأن الـ node من غير شبكة مش هيبقى Ready. والـ `coredns` بعدهم، لأنه pod ومحتاج node يشتغل عليه.
- **t3.large مش medium:** الـ medium بيشيل 17 pod بس، و Argo CD و Prometheus لوحدهم هياخدوا أكترهم.

## الصلاحيات من غير access keys

دي أقوى نقطة في المشروع، وركز عليها:

| مين محتاج AWS | بيثبت هو مين إزاي | فين |
|---|---|---|
| GitHub Actions | **OIDC**: GitHub بيديله ورقة "أنا الـ repo الفلاني"، و AWS بتديله صلاحية مؤقتة | `bootstrap/` و `modules/ecr` |
| pod جوه الـ cluster | **Pod Identity**: الـ service account مربوط بـ IAM role | `modules/pod-identity` |
| إنت | **Access entry** بالـ IAM بتاعك | `admin_principal_arns` |

مفيش access key محفوظ في أي حتة، فمفيش حاجة تتسرق.

## الأسرار (`modules/secrets`)

</div>

```mermaid
flowchart LR
  T[Terraform makes the password] --> S[AWS Secrets Manager] --> E[External Secrets] --> K[Kubernetes Secret] --> P[Pod env]
```

<div dir="rtl">

Git فيه **اسم** السر بس. خد بالك: الباسوردات موجودة في الـ state file، عشان كده الـ bucket مشفّر ومقفول.

## الـ bootstrap

Terraform محتاج bucket يحفظ فيه الـ state، و role يشتغل بيه، قبل أول مرة. مين يعملهم؟ ملف CloudFormation صغير بيتشغّل **مرة واحدة**. المشكلة دي اسمها chicken and egg.

الـ role ده محدود بـ region واحدة وبأسماء بتبدأ بـ `devops-lab`. بس لسه قوي: اللي بيقدر يعمل roles يقدر يدّيها صلاحيات كبيرة. في شركة هتضيف **permissions boundary**، والأحسن AWS account منفصل للـ lab.

## جرب بنفسك (من غير AWS)

</div>

```bash
cd terraform
terraform init -backend=false
terraform validate
terraform graph | head
```

<div dir="rtl">

## أسئلة انترفيو

- **الـ state ليه؟** عشان Terraform يعرف إن الـ `aws_vpc.this` اللي في الكود هو `vpc-0abc` على AWS.
- **اتنين شغّلوا apply مع بعض؟** الـ lock بيوقف التاني. هنا `use_lockfile` في S3 نفسها من غير DynamoDB.
- **`count` ولا `for_each`؟** مع `count` لو شلت عنصر من النص، اللي بعده كله بيتغير رقمه ويتعمل من جديد. `for_each` بيستخدم أسماء فمفيش المشكلة دي.

</div>
