<p align="center"><img src="./.github/assets/header.svg" width="100%" alt="Microservices DevOps lab. An e-commerce backend split into four Node.js services, taken from Docker Compose to Kubernetes and Amazon EKS."/></p>

<p align="center">
  <a href="https://github.com/Yousefa7medmaher/microservices-devops-lab"><img src="./.github/assets/nav-lab.svg" height="31" alt="DevOps lab (you are here)"/></a>
  <a href="https://github.com/Yousefa7medmaher/auth-service"><img src="./.github/assets/nav-auth.svg" height="31" alt="auth-service"/></a>
  <a href="https://github.com/Yousefa7medmaher/product-service"><img src="./.github/assets/nav-product.svg" height="31" alt="product-service"/></a>
  <a href="https://github.com/Yousefa7medmaher/cart-service"><img src="./.github/assets/nav-cart.svg" height="31" alt="cart-service"/></a>
  <a href="https://github.com/Yousefa7medmaher/order-service"><img src="./.github/assets/nav-order.svg" height="31" alt="order-service"/></a>
  <a href="https://github.com/Yousefa7medmaher/reusable-workflows"><img src="./.github/assets/nav-workflows.svg" height="31" alt="Workflows"/></a>
</p>

Six months of hands-on DevOps practice on one small shop. Every service has its own repository, database, Dockerfile, Kubernetes manifests and pipeline. This repository ties them together.

## <img src="./.github/assets/icon-services.svg" width="30" align="top" alt=""/> The repositories

Pick a card to open its repository.

<p align="center">
  <a href="https://github.com/Yousefa7medmaher/auth-service"><picture><source media="(max-width: 767px)" srcset="./.github/assets/card-auth.svg" width="640"/><img src="./.github/assets/card-auth.svg" width="49%" alt="auth-service. Express 5, MongoDB, JWT. Register, login, Google sign-in, and the token check that the other services call."/></picture></a>
  <a href="https://github.com/Yousefa7medmaher/product-service"><picture><source media="(max-width: 767px)" srcset="./.github/assets/card-product.svg" width="640"/><img src="./.github/assets/card-product.svg" width="49%" alt="product-service. Express 5, MongoDB, Redis. Catalogue, search, image upload to Cloudinary, and stock levels."/></picture></a>
  <a href="https://github.com/Yousefa7medmaher/cart-service"><picture><source media="(max-width: 767px)" srcset="./.github/assets/card-cart.svg" width="640"/><img src="./.github/assets/card-cart.svg" width="49%" alt="cart-service. Express, MongoDB. One cart for each user. Checks stock with product-service first."/></picture></a>
  <a href="https://github.com/Yousefa7medmaher/order-service"><picture><source media="(max-width: 767px)" srcset="./.github/assets/card-order.svg" width="640"/><img src="./.github/assets/card-order.svg" width="49%" alt="order-service. Express, MongoDB. Turns a cart into an order and tracks it until it is delivered."/></picture></a>
  <a href="https://github.com/Yousefa7medmaher/reusable-workflows"><picture><source media="(max-width: 767px)" srcset="./.github/assets/card-workflows.svg" width="640"/><img src="./.github/assets/card-workflows.svg" width="49%" alt="reusable-workflows. GitHub Actions. The shared CI, image build, security scan and EKS deploy workflows."/></picture></a>
  <a href="https://github.com/Yousefa7medmaher/AWS-SAA"><picture><source media="(max-width: 767px)" srcset="./.github/assets/card-saa.svg" width="640"/><img src="./.github/assets/card-saa.svg" width="49%" alt="AWS-SAA. Terraform, AWS. More AWS architectures as Terraform labs: VPC, ECS, Lambda and others."/></picture></a>
</p>

## <img src="./.github/assets/icon-architecture.svg" width="30" align="top" alt=""/> Architecture

<img src="./.github/assets/architecture.svg" width="100%" alt="How the services talk: product, cart and order send every token to auth-service to verify. Cart checks stock with product. Order reads the cart, then updates product stock. Each service has its own MongoDB, and product also uses a Redis cache."/>

| Service | Port | Calls | Data |
|---|---|---|---|
| [auth-service](https://github.com/Yousefa7medmaher/auth-service) | 5000 | none | MongoDB |
| [product-service](https://github.com/Yousefa7medmaher/product-service) | 3000 | auth | MongoDB, Redis |
| [cart-service](https://github.com/Yousefa7medmaher/cart-service) | 3003 | auth, product | MongoDB |
| [order-service](https://github.com/Yousefa7medmaher/order-service) | 3004 | auth, cart, product | MongoDB |

## <img src="./.github/assets/icon-usage.svg" width="30" align="top" alt=""/> Run it locally

The services are Git submodules, so clone with them included:

```bash
git clone --recurse-submodules https://github.com/Yousefa7medmaher/microservices-devops-lab.git
cd microservices-devops-lab
```

Add a `.env` file to each service folder (the variables are listed in each service README), then start everything:

```bash
docker compose up --build
curl http://localhost:5000/health
```

## <img src="./.github/assets/icon-cicd.svg" width="30" align="top" alt=""/> CI/CD

<img src="./.github/assets/pipeline.svg" width="100%" alt="How a commit ships: push to the service repository, lint and test, security scan, build the image and push it to Amazon ECR, then deploy with a workflow that is started by hand."/>

Each service keeps a short caller file. The logic lives in [reusable-workflows](https://github.com/Yousefa7medmaher/reusable-workflows):

| Workflow | What it does |
|---|---|
| [`node-ci.yml`](https://github.com/Yousefa7medmaher/reusable-workflows/blob/main/.github/workflows/node-ci.yml) | Installs, lints and tests |
| [`security-scan.yml`](https://github.com/Yousefa7medmaher/reusable-workflows/blob/main/.github/workflows/security-scan.yml) | Looks for secrets and checks the workflow files |
| [`docker-build.yml`](https://github.com/Yousefa7medmaher/reusable-workflows/blob/main/.github/workflows/docker-build.yml) | Builds the image and pushes it to Amazon ECR |
| [`deploy-eks.yml`](https://github.com/Yousefa7medmaher/reusable-workflows/blob/main/.github/workflows/deploy-eks.yml) | Applies the `k8s/` manifests and waits for the rollout |

Deploying is a manual step: `CD.yaml` in auth-service takes an image tag, a cluster and an environment, then calls `deploy-eks.yml`.

## <img src="./.github/assets/icon-docker.svg" width="30" align="top" alt=""/> Docker

| Practice | Why |
|---|---|
| Copy `package*.json` before the source | Dependencies are reinstalled only when they change |
| Multistage builds in product, cart and order | The build stage stays out of the final image |
| Non-root `appuser` | Less damage if a container is compromised |

## <img src="./.github/assets/icon-kubernetes.svg" width="30" align="top" alt=""/> Kubernetes

| Topic | In the manifests |
|---|---|
| Deployments | Replicas and rolling updates |
| Health probes | `/health` for liveness and `/ready` for readiness on every service |
| ConfigMaps and Secrets | Settings kept out of the image |
| Services | ClusterIP inside the cluster, LoadBalancer outside |
| StatefulSet | MongoDB with persistent volume claims |

## <img src="./.github/assets/icon-cloud.svg" width="30" align="top" alt=""/> Running on Amazon EKS

auth-service and its MongoDB running on a two-node EKS cluster, with the EBS CSI driver and metrics server installed.

**All pods running**

![kubectl get pods showing four auth-service pods and MongoDB running](./images/check-allpods-isRunning.png)

**Reached through the AWS load balancer**

![Health and ready checks answered through the load balancer address](./images/lb-test.png)

<details>
<summary>More screenshots</summary>

**Load balancer and endpoints**

![Services and endpoints in the micro-app namespace](./images/check-endpoints-toensurelb-is-shows.png)

**CPU and memory in use**

![kubectl top output for nodes and pods](./images/pod-resources-cpu-memory.png)

**Port forwarding from a laptop**

![kubectl port-forward to auth-service](./images/port-forwarding-auth-service.png)

**cart-service on minikube**

![cart-service answering its health check on minikube](./images/cart.png)

**product-service on minikube**

![product-service starting and answering on minikube](./images/product.png)

</details>

## <img src="./.github/assets/icon-roadmap.svg" width="30" align="top" alt=""/> Roadmap

- [x] Deploy to Amazon EKS
- [x] Build and push images to ECR from GitHub Actions
- [x] Shared deploy workflow for EKS
- [ ] Ingress controller with path-based routing
- [ ] Separate staging and production environments
- [ ] Secrets in HashiCorp Vault
- [ ] Prometheus, Grafana and a Horizontal Pod Autoscaler

## <img src="./.github/assets/icon-people.svg" width="30" align="top" alt=""/> Author

Built by [Yousef Ahmed Maher](https://github.com/Yousefa7medmaher). Images are on [Docker Hub](https://hub.docker.com/u/yousef2005).
