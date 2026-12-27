# Security policy

The MVP is a local tool for a single trusted developer. HDL, testbenches and compilation directives are executable input. Do not accept untrusted submissions, bind to a public interface, forward ports publicly or place this service behind a public proxy.

## Execution boundary

FastAPI uses an argument list and sends source over stdin. It checks Host, browser Origin, a custom header and request size. There is no cross-origin grant, account system or user authentication. Local processes can submit jobs. Use one server process and one worker. Docker access is privileged. Prefer a dedicated rootless daemon.

Each run uses a locally built, non-root scratch container with no host mounts, no external networking, dropped capabilities, no new privileges, Docker's default seccomp, read-only root and a private 16 MiB work tmpfs. There is no host execution fallback. The job can read packaged tools and container runtime files. The toolchain is trusted.

- One active job per server process, 160,000 request bytes and 32,768 characters per source.
- Ten seconds wall time for the Docker client, two CPU seconds per process, 256 MiB virtual memory per process, 64 file descriptors, 1 MiB per regular output file and a bounded reply.
- Docker requests 256 MiB memory and 32 processes per job. Rootless installations without cgroup delegation may ignore these aggregate limits. Check Docker warnings. Per-process limits do not guarantee total resource containment.
- Jobs normally self-remove. Cancellation attempts forced removal. After a daemon failure or server crash check `docker ps -a` for abandoned siliconlab jobs.

Tests check representative denials and resource exhaustion. They do not certify hostile multi-tenant isolation. Before considering public service, require independent review, hardened isolated workers, enforced quotas, authentication, rate limits, reliable job reclamation and abuse monitoring.

## Reporting

Use GitHub private vulnerability reporting if enabled, or contact the maintainer privately. Include versions, configuration and a minimal reproducer. Keep sensitive information and exploit details out of public issues.
