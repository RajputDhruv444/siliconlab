FROM scratch
COPY . /
ENV PATH=/bin TMPDIR=/work
WORKDIR /work
USER 65534:65534
ENTRYPOINT ["/bin/sh","/run.sh"]
