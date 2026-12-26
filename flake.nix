{
  description = "Tools of this project: `nix develop -c <tool>`";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";
  outputs =
    { nixpkgs, ... }:
    let
      pkgs = nixpkgs.legacyPackages.x86_64-linux;
    in
    {
      devShells.x86_64-linux.default = pkgs.mkShellNoCC {
        packages = with pkgs; [
          bun
          reuse
          treefmt
          shfmt
          nixfmt
          shellcheck
          yamllint
          markdownlint-cli2
          lychee
          hadolint
          actionlint
          zizmor
          deadnix
          # For scripts/build-japanese-font.ts.
          (python3.withPackages (python: [
            python.fonttools
            python.brotli
          ]))
        ];
      };
    };
}
