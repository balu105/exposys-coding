Kubernetes deployment manifests for Exposys SecureCode

Apply to cluster:

kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/mysql-deployment.yaml
kubectl apply -f k8s/redis-deployment.yaml
kubectl apply -f k8s/piston-deployment.yaml
kubectl apply -f k8s/server-deployment.yaml
kubectl apply -f k8s/client-deployment.yaml
kubectl apply -f k8s/nginx-deployment.yaml

Notes:
- Build and push images for server and client to a registry and update image names in manifests.
- Create a ConfigMap named `exposys-nginx-config` containing `default.conf` for nginx.
