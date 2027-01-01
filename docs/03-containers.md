<div dir="rtl">

# 3. الـ containers

## الـ Dockerfile سطر سطر

</div>

```dockerfile
FROM node:24-alpine AS deps
COPY package*.json ./
RUN npm ci --omit=dev
```

<div dir="rtl">

- **`package*.json` لوحدهم الأول:** Docker بيحفظ كل خطوة. لو الكود اتغير والـ packages لأ، الخطوة دي بتيجي من الـ cache.
- **`npm ci` مش `npm install`:** بينزّل الإصدارات اللي في الـ lock بالظبط. نفس النتيجة كل مرة.

</div>

```dockerfile
FROM node:24-alpine
COPY --from=deps /app/node_modules ./node_modules
USER 1000
CMD ["node", "src/server.js"]
```

<div dir="rtl">

- **Stage تانية:** الـ image النهائية فيها اللي بيشتغل بس.
- **`USER 1000`:** لو حد اخترق الـ app، مش هيبقى root. الرقم مهم لأن `runAsNonRoot` في Kubernetes بيتأكد منه.
- **`node` مش `npm start`:** الـ npm مش دايمًا بيوصّل إشارة `SIGTERM`. من غيرها الـ app مش هيعرف إنه بيتقفل، والطلبات المفتوحة هتتقطع.

الـ frontend مختلف: Node بيبني الملفات بس، والـ image النهائية فيها nginx وملفات ثابتة.

## شغّله على جهازك

</div>

```bash
git clone --recurse-submodules https://github.com/Yousefa7medmaher/microservices-devops-lab
cd microservices-devops-lab
cp .env.example .env      # change the values
docker compose up --build
```

<div dir="rtl">

افتح <http://localhost:8080>، وادخل بالـ admin اللي في `.env`، وضيف منتج من Manage shop.

## إيه اللي في Docker Compose

- **`gateway`** هو الباب الوحيد. باقي الـ containers مالهاش ports مفتوحة. ده نفس دور الـ Ingress على Kubernetes، وبنفس الأربع قواعد.
- **`depends_on: service_healthy`:** استنى الداتابيز **تجاوب**، مش بس تقوم.
- **`read_only: true`:** الـ container مش بيقدر يكتب على الـ disk غير في `/tmp`.

## جرب بنفسك

</div>

```bash
# The shop keeps working without its cache
docker compose stop redis
curl localhost:8080/api/products
docker compose start redis

# Buy something automatically
ADMIN_EMAIL=admin@shop.local ADMIN_PASSWORD=<yours> node scripts/e2e.mjs

# Who am I inside the container?
docker compose exec auth-service id
```

<div dir="rtl">

## أسئلة انترفيو

- **CMD ولا ENTRYPOINT؟** الـ ENTRYPOINT هو البرنامج، والـ CMD القيم الافتراضية اللي سهل تغيّرها.
- **إزاي تصغّر image؟** multi-stage، و base صغيرة زي alpine، و `.dockerignore`.
- **الـ image سليمة أمنيًا؟** Trivy بيفحصها في كل CI. في المشروع ده لقى فعلًا ثغرات critical في الـ nginx الجاهز، فبنيناها على Alpine.

</div>
