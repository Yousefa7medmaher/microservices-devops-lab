<div dir="rtl">

# 2. الـ services وبتكلم بعض إزاي

## التلات طرق للتواصل هنا

**1. الـ token بتاع المستخدم.** لما تعمل login، الـ auth بيديك JWT. كل service بتاخده منك وتسأل `GET /verify-token` في الـ auth: "ده مين؟".

**2. من service لـ service بالنيابة عن المستخدم.** الـ order بيبعت نفس الـ token للـ cart، فالـ cart بيرجع سلة الشخص ده بس.

**3. من service لـ service باسمها هي.** المستخدم العادي مينفعش يغيّر الـ stock. فالـ order بيبعت header اسمه `x-service-key`، والـ product عنده نفس المفتاح.

العناوين أسماء مش IPs: زي `http://auth-service:5000`. الاسم ده هو اسم الـ container في Compose، واسم الـ Service في Kubernetes.

## إنشاء الأوردر: أهم حاجة تفهمها

الـ stock في database والأوردر في database تانية، فمفيش transaction تجمعهم. الحل اسمه **saga**: كل خطوة ليها خطوة بترجّعها.

</div>

```mermaid
sequenceDiagram
  participant O as order
  participant C as cart
  participant P as product
  O->>C: 1. read the cart
  O->>P: 2. take item A
  O->>P: 3. take item B
  alt B is sold out
    P-->>O: 409
    O->>P: put A back
  else
    O->>O: 4. save the order
    O->>C: 5. empty the cart
  end
```

<div dir="rtl">

الكود: `takeStock` و `returnStock` في `order-service/src/services/product.service.js`.

**حدودها:** لو الـ order وقع بالظبط بين خطوة 3 و 4، الـ stock هيفضل ناقص. في production بيتحل بـ message queue (زي SQS) وبتسجيل كل خطوة. ده امتداد كويس للمشروع.

## الـ race condition

اتنين طلبوا آخر قطعة في نفس اللحظة. الكود القديم:

</div>

```js
const product = await Product.findById(id); // both read stock = 1
product.stock -= quantity;                  // both write 0
await product.save();                       // two orders, one item
```

<div dir="rtl">

الجديد بيعمل الشرط والتعديل في خطوة واحدة جوه MongoDB:

</div>

```js
Product.findOneAndUpdate(
  { _id: id, stock: { $gte: quantity } }, // only if there is enough
  { $inc: { stock: -quantity } }
);
```

<div dir="rtl">

## الـ bugs اللي اتصلحت

| فين | المشكلة | الحل |
|---|---|---|
| order | الـ routes مكانتش متوصلة في `server.js`، فمفيش أوردر كان بيتعمل أصلًا | `app.use('/api/orders', orderRoutes)` |
| auth | أي حد يبعت `"role": "admin"` في التسجيل يبقى admin | الـ role بيتتجاهل، وأول admin بييجي من الـ environment |
| auth | من غير Google credentials الـ service بتقع وهي بتقوم | الـ Google login بقى اختياري |
| auth | `{"email": {"$gt": ""}}` بتوصل لـ MongoDB كـ query | بنقبل نص بس |
| product | رفع منتج بصورة كان بيفشل دايمًا، لأن الـ form بيبعت السعر كنص | بنحوّله لرقم ونتأكد منه |
| product | الـ cache key مكانش فيه الفلاتر، فممكن ترجع نتيجة فلتر تاني | كل الـ parameters دخلت في الـ key |
| product | لو Redis وقع، الـ pods كلها بتخرج من الخدمة | الـ readiness بيعتمد على MongoDB بس |
| cart | أي URL غلط كان بيرجع 500 | الـ error handler لازم ياخد 4 arguments |
| cart | كمية سالبة كانت بتعدي | لازم رقم صحيح من 1 وطالع |
| cart و order | لو الـ auth واقع، المستخدم بياخد 401 ويتعمله logout | دلوقتي 503: "المشكلة عندنا مش عندك" |

## health و ready

- **`/health` (liveness):** الـ process عايشة؟ لو لأ، Kubernetes بيعمل **restart**.
- **`/ready` (readiness):** تقدر تستقبل طلبات؟ لو لأ، Kubernetes **بيوقف يبعتلها** بس.

**غلطة مشهورة:** تحط فحص الداتابيز في الـ liveness. لو الداتابيز وقعت دقيقة، Kubernetes هيفضل يعمل restart لكل الـ pods ويزود المشكلة.

## جرب بنفسك

</div>

```bash
cd order-service && npm ci && npm test
```

<div dir="rtl">

افتح `test/app.test.js`، وشوف إزاي server صغير بيمثل دور الـ services التانية من غير database.

## أسئلة انترفيو

- **401 ولا 403 ولا 409 ولا 503؟** 401: مش عارفينك. 403: عارفينك بس مش مسموحلك. 409: الطلب صح بس الحالة اتغيرت (خلصت الكمية). 503: إحنا واقعين.
- **عيب إن كل طلب يسأل الـ auth؟** لو وقع، الكل بيقف. البديل: كل service تتأكد من الـ JWT بنفسها بـ public key، بس وقتها صعب تلغي token قبل ما ينتهي.

</div>
