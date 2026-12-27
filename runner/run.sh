set -eu
ulimit -v 262144
cat > source.sv
status=compile
if iverilog -B/ivl -g2012 -Wall -s tb -o model source.sv > compile.log 2>&1; then
  status=runtime
  if vvp -M/ivl -N model > runtime.log 2>&1; then status=ok; fi
fi
echo "$status"
for file in compile.log runtime.log wave.vcd; do
  if [ -f "$file" ]; then base64 -w0 "$file"; fi
  echo
done
