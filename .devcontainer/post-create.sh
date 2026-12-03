#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update
sudo apt-get install -y openjdk-17-jdk wget unzip

export JAVA_HOME="$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
WORKSPACE_DIR="$PWD"

mkdir -p "$ANDROID_HOME/cmdline-tools"
cd /tmp
wget -q https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip -O android-tools.zip
rm -rf "$ANDROID_HOME/cmdline-tools/latest"
unzip -q android-tools.zip -d "$ANDROID_HOME/cmdline-tools"
mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"

# `yes` exits with SIGPIPE after sdkmanager accepts the final prompt. Do not
# treat that expected exit as a failed provisioning step under `pipefail`.
set +o pipefail
yes | sdkmanager --licenses
set -o pipefail
sdkmanager \
  "platform-tools" \
  "platforms;android-35" \
  "build-tools;35.0.0" \
  "ndk;27.1.12297006" \
  "cmake;3.22.1"

printf 'sdk.dir=%s\n' "$ANDROID_HOME" > "$WORKSPACE_DIR/android/local.properties"
