#!/usr/bin/env python3
import json
import socket

sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
sock.connect("/var/run/qemu-server/101.qmp")
buf = b""


def read_line():
    global buf
    while b"\n" not in buf:
        chunk = sock.recv(65536)
        if not chunk:
            break
        buf += chunk
    line, buf = buf.split(b"\n", 1)
    return line


print(read_line().decode())
sock.sendall(b'{"execute":"qmp_capabilities"}\n')
print(read_line().decode())
payload = {
    "execute": "screendump",
    "arguments": {"filename": "/tmp/vm101.ppm"},
}
sock.sendall((json.dumps(payload) + "\n").encode())
print(read_line().decode())
sock.close()
