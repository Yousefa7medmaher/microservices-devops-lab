<div dir="rtl">

# 9. التشغيل على AWS والمسح

## التكلفة الأول

تقريبًا **0.36 دولار في الساعة** في us-east-1، يعني حوالي **9 دولار في اليوم** و **265 في الشهر** لو سبته شغال:

| الحاجة | في الساعة |
|---|---|
| EKS control plane | 0.100 |
| 2 × t3.large | 0.166 |
| NAT gateway | 0.045 |
| Load balancer | 0.023 |
| Disks و IPs و secrets | 0.030 تقريبًا |

الـ traffic زيادة. **ذاكر وامسح في نفس اليوم**، والمرة الجاية ترجع بنفس الخطوات. ومن AWS Budgets اعمل تنبيه بالإيميل.

## الخطوات

### 1. مستخدم IAM ليك

متشتغلش بالـ root account، و EKS أصلًا مش بيقبله. اعمل IAM user أو role ليك من الـ console، وشغّل عليه MFA.

### 2. الـ bootstrap (مرة واحدة)

</div>

```bash
aws cloudformation deploy --region us-east-1 \
  --stack-name devops-lab-bootstrap \
  --template-file bootstrap/cloudformation.yaml \
  --capabilities CAPABILITY_NAMED_IAM

aws cloudformation describe-stacks --region us-east-1 --stack-name devops-lab-bootstrap --query 'Stacks[0].Outputs'
```

<div dir="rtl">

### 3. إعدادات الـ infra repo على GitHub

Settings ثم Environments: اعمل `dev`، واقصره على branch `main`. وفي Settings ثم Actions ثم Variables:

| المتغير | القيمة |
|---|---|
| `STATE_BUCKET` | من الخطوة 2 |
| `TERRAFORM_ROLE_ARN` | من الخطوة 2 |
| `ADMIN_PRINCIPAL_ARNS` | `["arn:aws:iam::<account>:user/<you>"]` |

### 4. Terraform

Actions ثم Terraform ثم Run workflow. اختار `plan` الأول **واقراه**، وبعدين `apply`. بياخد حوالي 20 دقيقة وبيركّب Argo CD في الآخر.

### 5. وصّل الـ services

في كل repo من الخمسة (الأربع services و `microservices-devops-lab`):

- Variable اسمه `AWS_ROLE_ARN`: القيمة مكتوبة في ملخص خطوة 4.
- Secret اسمه `INFRA_REPO_TOKEN`: الـ token من [ملف 7](07-pipelines.md).

وبعدها Actions ثم CI ثم Run workflow على الـ main branch. لحد ما ده يخلص، طبيعي تشوف الـ pods في `ImagePullBackOff`، لأن مفيش images لسه.

### 6. افتح المتجر

</div>

```bash
aws eks update-kubeconfig --region us-east-1 --name devops-lab-dev
kubectl get applications -n argocd      # all Synced and Healthy
kubectl get ingress -n shop             # the ADDRESS is your shop

# The shop admin's password
aws secretsmanager get-secret-value --region us-east-1 --secret-id devops-lab/dev/auth-service --query SecretString --output text
```

<div dir="rtl">

**العنوان HTTP مش HTTPS**، فمتكتبش فيه باسورد بتستخدمه في حتة تانية. لما يبقى عندك domain، اعمل شهادة في ACM وحط الـ ARN في `envs/dev/common.yaml`.

## المسح

Actions ثم Terraform ثم `destroy`، واكتب `destroy` في خانة التأكيد.

**ليه مش `terraform destroy` على طول؟** الـ load balancer والـ disks عملهم Kubernetes مش Terraform، فـ Terraform ميعرفهمش. لو سابهم، الـ VPC مش هيتمسح والفلوس هتكمل. `scripts/before-destroy.sh` بيمسحهم الأول.

بعدها اتأكد بنفسك إن مفيش حاجة فضلت:

</div>

```bash
aws resourcegroupstaggingapi get-resources --region us-east-1 --tag-filters Key=Project,Values=devops-lab --query 'ResourceTagMappingList[].ResourceARN'
aws ec2 describe-volumes --region us-east-1 --filters Name=status,Values=available --query 'Volumes[].VolumeId'
aws elbv2 describe-load-balancers --region us-east-1 --query 'LoadBalancers[].LoadBalancerName'
```

<div dir="rtl">

الـ state bucket بيفضل عن قصد، وتكلفته شبه صفر.

</div>
