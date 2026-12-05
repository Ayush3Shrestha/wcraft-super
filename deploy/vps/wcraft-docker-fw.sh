#!/bin/sh
# Keeps Docker containers away from the cloud metadata service on
# 169.254.169.254 (instance details, credentials), so a bug in the app can't
# be used to read it. On Oracle Cloud the same address is also the DNS server,
# so DNS (port 53) to it stays allowed.
#
# Usage: wcraft-docker-fw.sh start|stop   (run by wcraft-docker-fw.service)
set -eu
CHAIN=WCRAFT-META

case "${1:-start}" in
  start)
    iptables -N "$CHAIN" 2>/dev/null || true
    iptables -F "$CHAIN"
    iptables -A "$CHAIN" -d 169.254.169.254/32 -p udp --dport 53 -j RETURN
    iptables -A "$CHAIN" -d 169.254.169.254/32 -p tcp --dport 53 -j RETURN
    iptables -A "$CHAIN" -d 169.254.0.0/16 -j DROP
    iptables -C DOCKER-USER -j "$CHAIN" 2>/dev/null || iptables -I DOCKER-USER -j "$CHAIN"
    ;;
  stop)
    while iptables -D DOCKER-USER -j "$CHAIN" 2>/dev/null; do :; done
    iptables -F "$CHAIN" 2>/dev/null || true
    iptables -X "$CHAIN" 2>/dev/null || true
    ;;
  *)
    echo "usage: $0 start|stop" >&2
    exit 2
    ;;
esac
