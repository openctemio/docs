# Several sensors on one host: set up the multi-sensor kit (sensors.sh) once,
# as its guide says: https://github.com/openctemio/sensor/tree/main/deploy/multi
# Then, in the kit's directory, add this sensor. It starts, prints its pairing
# code, the link to approve it on and its fingerprint, and ends once paired.
./sensors.sh add 'openctem-sensor' --api-url 'https://openctem.example.com' --pairing-code 'ABCD-2345' --ca-sha256 805437a1e1322b67d5e7f6f6bfc9069ba7006444da415fe7acad15fbd8bfbd5b
# This sensor scans internal networks: add SENSOR_ALLOW_PRIVATE_TARGETS=1 to its
# environment in the kit (the guide shows where), or the host refuses private addresses.
# To pin this sensor to the networks you listed, add SENSOR_ALLOWED_RANGES=<list> to its
# environment in the kit (the guide shows where); the kit does not carry the pin.
