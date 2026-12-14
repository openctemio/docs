# Fixture page

1. Open **Discovery > Sensors > Add sensor** and choose **Show the command**.
2. Approve with **Approve into** the organization.
3. Under **Where will it run?** pick **Docker**; a **Standard recon** scan is fine.
4. **Not** a label: emphasis is skipped.
5. Choose **Pair a sensor that shows a code**.

```bash
./install.sh --yes --host ctem.example.com \
  --admin-email admin@example.com --backup-admin-email breakglass@example.com \
  --recovery-kit-out /root/kit.age
docker run --rm ghcr.io/openctemio/sensor:v1.2.3 -outbox-status
```

`bootstrap-admin -email=admin@example.com -org-name=Example` and `bootstrap-admin invite -email=a@example.com`.
Set SENSOR_MIN_VERSION=v0.40.0 on the API.
The old `SENSOR_MIN_VERSION` is retired.
