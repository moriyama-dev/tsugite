# Homebrew cask for Tsugite. Updated by the Release workflow.
#   brew tap moriyama-dev/tsugite https://github.com/moriyama-dev/tsugite
#   brew install --cask moriyama-dev/tsugite/tsugite
cask "tsugite" do
  arch arm: "arm64", intel: "x86_64"

  version "0.4.2"
  sha256 arm:   "67e0537bd2e61e225cdac1a3d4649058f4a7daee6afe39a3ef7ae04b5a17a61d",
         intel: "6d38cc75d0f4e8f2312900fb717f1d097f53053ce56f946c9ff64e1e97768216"

  url "https://github.com/moriyama-dev/tsugite/releases/download/#{version}/tsugite-#{version}-macos-#{arch}.dmg"
  name "Tsugite"
  desc "Terminal with Tailscale machines and a file explorer that follows your shell"
  homepage "https://github.com/moriyama-dev/tsugite"

  depends_on macos: :monterey

  app "Tsugite.app"

  # The app is not notarized: remove the quarantine flag so that it opens
  # without the "cannot be verified" warning.
  postflight_steps do
    run "/usr/bin/xattr", args: ["-dr", "com.apple.quarantine", "{{appdir}}/Tsugite.app"]
  end

  zap trash: "~/Library/Application Support/tsugite"
end
