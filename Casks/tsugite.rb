# Homebrew cask for Tsugite. Updated by the Release workflow.
#   brew tap moriyama-dev/tsugite https://github.com/moriyama-dev/tsugite
#   brew install --cask moriyama-dev/tsugite/tsugite
cask "tsugite" do
  arch arm: "arm64", intel: "x86_64"

  version "0.4.1"
  sha256 arm:   "25e361289a3febf095337d71792a79e9dfcbe4b7570d24965c04c9fc96013fdd",
         intel: "f7866f6437f80cd22eaeaa81e9446abc1e3510b96222065102696d249d9c4ff0"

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
