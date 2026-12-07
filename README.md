# score_cicd-actions

Reusable GitHub Actions for S-CORE CI/CD automation. For reusable workflows, see the [score_cicd-workflows](https://github.com/eclipse-score/cicd-workflows) repository.

## Actions

- [`inter-repo-access`](./inter-repo-access/README.md): resolve one auth mode and configure git for consistent cross-repository access.
- [`setup-qnx-sdp`](./setup-qnx-sdp/README.md): setup QNX SDP environment for CI/CD workflows.
- [`setup-bazel-cache`](./setup-bazel-cache/README.md): configure Bazel caching with opinionated defaults.
- [`unblock-user-namespace-for-linux-sandbox`](./unblock-user-namespace-for-linux-sandbox/README.md): allow Bazel's `linux-sandbox` to create user namespaces on Ubuntu runners.
- [`prune-cache`](./prune-cache/README.md): keep only the newest GitHub Actions cache generation per cache family and Git ref, deleting older ones.
- [`warm-bazel-repository-cache`](./warm-bazel-repository-cache/README.md): validate and warm Bazel repository cache for configured variants (supports validation-only dry runs).

## Self Testing

Most actions have a self-test workflow in the `.github/workflows` directory (`test-*.yml`) that exercises the action in a real runner environment. These workflows are reusable (`workflow_call`) and are executed from the [`PR workflow`](./.github/workflows/_local_on_pr.yml).

## Release overview

Actions are released independently with `<action-name>/vMAJOR.MINOR.PATCH` tags.
The [Monorepo Release](https://github.com/eclipse-score/tools/tree/main/monorepo_release)
tool from `eclipse-score/tools` shows which actions have changed since their
latest tag:

```sh
uvx --from 'git+https://github.com/eclipse-score/tools.git#subdirectory=monorepo_release' \
  monorepo-release status
```

The command fetches tags from the remote of the current branch. Run it from a
branch that tracks `eclipse-score/cicd-actions`, or fetch its tags first.

The [Monorepo releases workflow](.github/workflows/monorepo-releases.yml) runs
`status` on pull requests against `main`, pushes to `main` and manual starts. Its
job summary shows release status and relevant commits for each action.

To release an action, start the workflow manually and enter the action name in
the `draft` field. The workflow then creates a GitHub release draft for `main`
with the next version and the release notes, and links it in the job summary. If
a draft already exists, it links that draft and leaves it unchanged. Review the
draft in GitHub and publish it to create the tag. See the tool's documentation
for the version rules. Locally, the same works with:

```sh
uvx --from 'git+https://github.com/eclipse-score/tools.git#subdirectory=monorepo_release' \
  monorepo-release draft <action-name> --repo eclipse-score/cicd-actions [--dry-run]
```

The local command also counts tags that exist only in your checkout or fork, so
it can pick a different baseline. Prefer the workflow for real releases.

The workflow and the commands above all use the tool's `main` branch.

The action-name rules in [the labeler configuration](.github/labeler.yml) define
the action directories for both the release overview and automatic PR labels. The
labeler reads configuration from the base branch, so new rules take effect after
merging.

## Dependency updates

Dependabot groups npm security updates across `setup-bazel-cache` and
`setup-qnx-sdp`. Scheduled minor and patch updates form a separate group;
scheduled major version updates remain separate for review.

For each Dependabot PR that changes an action manifest or lockfile,
[`dependabot-build.yml`](./.github/workflows/dependabot-build.yml) builds both
JavaScript actions with the Node and npm versions used by pre-commit. It runs
lint and available unit tests before uploading changed distribution bundles.
The build has read-only repository access and receives no bot credentials.

[`dependabot-commit.yml`](./.github/workflows/dependabot-commit.yml) runs after a
successful build, using publisher code from the default branch on a fresh
runner. It accepts only the five generated `dst/**/index.js` paths from the
artifact and checks that the same-repository Dependabot PR is still open at the
built commit. An atomic expected-head check prevents races with newer pushes.
Unchanged bundles produce no commit.

The publisher uses the existing organization secret `SCORE_BOT_CLASSIC_PAT`
so its follow-up commit triggers the normal PR checks automatically. Forks need
to provide their own bot PAT under that name to enable publishing. Both workflows
must be on the default branch before publishing works. Existing Dependabot PRs
need to be rebased onto that version so their branches include the build helper.

## Why are the actions in a separate repository?

While it's possible to call actions in the same repository, as witnessed by the self-tests, it is not (easily) possible to do that from a reusable workflow. Since reusable workflows are a key part of our strategy for sharing CI/CD logic, we place the actions in a separate repository to ensure they can be used from any workflow in any repository.

## Do they work outside of S-CORE?

Yes! However, testing is focused on the eclipse-score use case. Forks and private copies of S-CORE should work fine. GitHub Server and GitHub Data Residency are untested, so compatibility is not guaranteed — we welcome fixes but cannot offer support for those environments.
