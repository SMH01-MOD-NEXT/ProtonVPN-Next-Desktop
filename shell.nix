{ pkgs ? import <nixpkgs> {} }:

let
  my-python = pkgs.python3.withPackages (ps: with ps; [
    cryptography
    babel
    bcrypt
    psutil
    flask
    flask-cors
    sentry-sdk
    setuptools
  ]);
in
pkgs.mkShell {
  packages = with pkgs; [
    go
    nodejs
    electron
    my-python
  ];

  shellHook = ''
    # Prevent npm from downloading the broken pre-compiled Electron binary
    export ELECTRON_SKIP_BINARY_DOWNLOAD=1
    
    # Force local scripts to use the system-provided Electron binary
    export ELECTRON_OVERRIDE_DIST_PATH="${pkgs.electron}/bin/"
    
    echo "🚀 ProtonVPN-Next development environment loaded!"
    echo "--------------------------------------------------------"
    echo "🛠️  Backend (Python API): Ready"
    echo "🎨 Frontend: cd frontend && npm install && npm run build"
    echo "🖥️  Run app: cd electron && npm start"
    echo "--------------------------------------------------------"
  '';
}