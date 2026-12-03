---
title: Getting Started
description: "Install Node and Eleventy and run a first site on your computer."
eleventyNavigation:
  key: Getting Started
  order: 1
templateEngineOverride: md
---

This page takes you from an empty folder to an Eleventy (11ty) site running on your computer. You need a terminal and a text editor such as VS Code.

> **This site teaches Eleventy v4, which is a pre-release.** Eleventy is being renamed **Build Awesome**, and v4 will be the first Build Awesome release. We use the v4 alpha (4.0.0-alpha.12) so that what you learn here still applies when v4 is final. If you need the stable release for a production project, install v3.1.8 instead (`npm install -D @11ty/eleventy@3`). Most of this site works the same way on v3. See [Eleventy v4 (Build Awesome)](/en/v4/) for what changed.

## Install Node.js

Eleventy is written in JavaScript. Your browser can run JavaScript, but to run it in the terminal you need **Node.js**. Install the current **LTS** ("long-term support") release, Node 26. Eleventy v4 needs Node 22.15 or newer.

- **Mac or Windows:** download the LTS installer from [nodejs.org](https://nodejs.org/en/download) and run it.
- **Mac with Homebrew:** `brew install node@26`
- **Linux:** your distribution's package is often out of date. Use the instructions on [nodejs.org](https://nodejs.org/en/download) instead.

If you work on several projects that need different Node versions, use a version manager such as [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm). With nvm:

```bash
nvm install 26     # install Node 26
nvm use 26         # use it in this terminal
nvm ls             # list the versions installed on your machine
```

Put the version in a `.nvmrc` file at the root of each project. Then `nvm use` (with no number) picks the right version, and the GitHub Actions workflow on the [Deployment](/en/deployment/) page reads the same file:

```bash
echo 26 > .nvmrc
nvm use
```

To check what you have:

```bash
node --version     # e.g. v26.x.x
npm --version
```

## A quick tour of Node, npm and npx

Installing Node gives you three new commands:

- **`node`** runs JavaScript. `node` on its own opens a shell much like your browser's console. `node myfile.js` runs a file.
- **`npm`** (Node Package Manager) installs packages, which are bundles of code shared on [npmjs.com](https://www.npmjs.com/).
  - `npm init -y` creates a `package.json` file. It records which packages your project needs and the scripts it can run.
  - `npm install <package>` (or `npm i`) downloads a package into the `node_modules` folder. It also records the exact version in `package-lock.json`.
  - `npm install` with no package name installs everything listed in `package.json`. Run it after you clone someone else's project.
  - `npm uninstall <package>` removes a package.
- **`npx`** runs a command from a package installed in your project, for example `npx @11ty/eleventy`.

Commit `package.json` and `package-lock.json` to git. Never commit `node_modules`, because it is large and anyone can recreate it with `npm install`.

## Create a project

```bash
mkdir my-project
cd my-project
npm init -y                        # create package.json
npm pkg set type=module            # use modern JavaScript modules (import/export)
npm install -D --save-exact @11ty/eleventy@canary   # install Eleventy v4 (pre-release)
```

`@canary` is the npm tag for the newest v4 pre-release, and it moves whenever a new alpha comes out. `--save-exact` records that exact version (for example `4.0.0-alpha.12`) instead of a range, so a later alpha with breaking changes doesn't slip in when someone runs `npm install`. Upgrade on purpose, by running the same command again and testing.

You may also see a second package name, `@awesome.me/buildawesome`, in the v4 release notes. For now, stick with `@11ty/eleventy`. It is the package this site and its examples use.

`npm pkg set type=module` tells Node that this project uses ES modules, so the config file can use `import` and `export`. All the examples on this site assume it.

Next, add two scripts to `package.json` so you don't have to remember the commands, and an `engines` field that records the Node version the project needs:

```json
{
  "type": "module",
  "scripts": {
    "build": "eleventy",
    "serve": "eleventy --serve"
  },
  "engines": {
    "node": ">=22.15"
  },
  "devDependencies": {
    "@11ty/eleventy": "4.0.0-alpha.12"
  }
}
```

Create a `.gitignore` file so git ignores generated files:

```
node_modules
_site
```

## Your first page

Create `index.md`:

```markdown
# Hello from Eleventy

This page was written in Markdown.
```

Then run:

```bash
npm run serve
```

Open <http://localhost:8080/> in your browser. Eleventy converted `index.md` into `_site/index.html` and is serving it. The server watches your files, so if you edit `index.md` and save, the browser reloads.

In v4 the development server only listens on your own computer (`localhost`), so other devices on your network can't open it. That is the safer default. If you need to test on a phone, see [Eleventy v4](/en/v4/).

The two scripts:

| Command | What it does |
|---|---|
| `npm run build` | Builds the site once into `_site/`. This is what you deploy. |
| `npm run serve` | Builds the site, serves it at localhost:8080, and rebuilds whenever a file changes. |

Press `Ctrl+C` to stop the server.

## Next steps

- [How 11ty works](/en/how-11ty-works/): layouts, front matter and collections.
- [Configuration](/en/configuration/): the `eleventy.config.js` file.
- [Eleventy v4 (Build Awesome)](/en/v4/): what is new in v4 and how to upgrade a v3 project.
- The official [Get Started](https://www.11ty.dev/docs/get-started/) guide.
