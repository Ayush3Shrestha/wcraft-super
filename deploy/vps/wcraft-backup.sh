#!/bin/sh
# Nightly backup of the shop: a MongoDB dump and the uploaded images.
# Keeps 14 days in $BACKUP_DIR. Copy that folder off the server too.
set -eu

SECRETS=${WCRAFT_SECRETS:-/srv/wcraft/secrets}
BACKUP_DIR=${WCRAFT_BACKUPS:-/srv/wcraft/backups}
DAY=$(date +%F)
umask 077
mkdir -p "$BACKUP_DIR"

# Database. With MongoDB on this server (localdb profile), dump it from inside
# its container as root; otherwise dump Atlas from a throwaway container using
# mongo_uri from backend.env.
MONGO_CONTAINER=$(docker ps -q --filter name='^wcraft-mongo-1$')
if [ -n "$MONGO_CONTAINER" ]; then
  docker exec "$MONGO_CONTAINER" sh -c 'mongodump --uri "mongodb://$MONGO_INITDB_ROOT_USERNAME:$MONGO_INITDB_ROOT_PASSWORD@localhost:27017/?authSource=admin" --archive --gzip --quiet' \
    > "$BACKUP_DIR/db-$DAY.archive.gz.part"
else
  docker run --rm --network bridge --env-file "$SECRETS/backend.env" docker.io/library/mongo:8 \
    sh -c 'mongodump --uri "$mongo_uri" --archive --gzip --quiet' > "$BACKUP_DIR/db-$DAY.archive.gz.part"
fi
mv "$BACKUP_DIR/db-$DAY.archive.gz.part" "$BACKUP_DIR/db-$DAY.archive.gz"

# Uploaded images, from the compose volume (skipped if the stack never ran,
# so the backup doesn't create an empty volume before the first start)
if ! docker volume inspect wcraft_uploads >/dev/null 2>&1; then
  echo "No uploads volume yet; skipping images"
  exit 0
fi
docker run --rm -v wcraft_uploads:/uploads:ro docker.io/library/alpine:3 tar -C /uploads -czf - . > "$BACKUP_DIR/uploads-$DAY.tar.gz.part"
mv "$BACKUP_DIR/uploads-$DAY.tar.gz.part" "$BACKUP_DIR/uploads-$DAY.tar.gz"

find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'db-*' -o -name 'uploads-*' \) -mtime +14 -delete
echo "Backup done: $BACKUP_DIR/db-$DAY.archive.gz, $BACKUP_DIR/uploads-$DAY.tar.gz"
