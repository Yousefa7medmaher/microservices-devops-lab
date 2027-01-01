# microservices-infra

Everything that runs the [shop](https://github.com/Yousefa7medmaher/microservices-devops-lab) on Amazon EKS: Terraform builds the cluster, Helm describes the services, and Argo CD keeps the cluster equal to this repository.

**Study guide, step by step in Arabic: [docs/](docs/README.md)**

```mermaid
flowchart LR
  subgraph GitHub
    S[service repositories] -->|new image tag| I[this repository]
  end
  S -->|push image| ECR
  subgraph AWS
    ECR --> K[EKS]
    SM[Secrets Manager] --> K
    ALB[Load balancer] --> K
  end
  I -->|Argo CD pulls| K
```

| Folder | What is in it |
|---|---|
| `bootstrap/` | One-time setup: the Terraform state bucket and the role for GitHub Actions |
| `terraform/` | VPC, EKS, ECR, secrets and IAM roles |
| `charts/` | `microservice` (used by all five services), `mongodb`, `redis`, `platform`, `monitoring` |
| `envs/` | What differs per service. CI writes the image tags here |
| `argocd/` | How Argo CD is installed, and the list of everything it runs |
| `scripts/` | Install Argo CD, clean up before a destroy, and the tests that CI runs |

## Use it

It costs about 0.36 USD an hour while it runs. The steps, and how to remove everything again, are in [docs/09-run-it.md](docs/09-run-it.md).

Check the charts without AWS:

```bash
scripts/check-charts.sh                                  # needs helm and kubeconform
kind create cluster --name shop
scripts/test-on-kind.sh ../microservices-devops-lab      # the whole shop on your laptop
```

## Known limits

This is a lab, not a production setup:

- One NAT gateway, and one copy of each MongoDB without backups
- HTTP until you add a domain and a certificate (`envs/dev/common.yaml`)
- Alerts show up in Alertmanager but are not sent anywhere yet
- The Kubernetes API address is open to the internet, protected by IAM sign-in
