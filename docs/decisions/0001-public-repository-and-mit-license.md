# DR-0001: Public Repository and MIT License

**Status:** Accepted  
**Date:** 2026-11-24  
**Revised:** 2026-12-07

## Context and Problem Statement

Run My Day is a personal productivity app and a professional portfolio piece, meant for public use. REA already exists, so a proprietary copy has little value, and the project should still keep ways to earn money. How is the source code shared?

## Considered Options

- A public repository under the MIT License
- A public repository under the AGPL-3.0 License
- A private repository

## Decision Outcome

Chosen option: "A public repository under the MIT License", because it shows the developer's technical skills and end-to-end product ownership, and still lets the project charge for managed deployments and hosted services.

### Consequences

- Good, because standard GitHub-hosted runners are free in public repositories, subject to usage limits.
- Good, because outside contributions are possible if the project gains traction.
- Good, because the project can accept voluntary sponsorships.
- Good, because pricing can be decided apart from the source code license.
- Bad, because third parties may reuse, change, and sell the software, including competing hosted deployments.
- Bad, because secrets, credentials, and personal data must stay out of the repository.

## Pros and Cons of the Options

### A public repository under the MIT License

- Good, because the MIT License lets anyone use, change, and share the software with few limits.
- Good, because the only condition is keeping the copyright and license notice.

### A public repository under the AGPL-3.0 License

- Good, because anyone who runs a changed copy as a network service must offer its source code to the users of that service.
- Bad, because a competing hosted copy is still allowed, since the AGPL-3.0 License allows charging for the software.
- Bad, because the license adds conditions: disclose the source, keep the same license, and state the changes.

### A private repository

- Good, because only people given access can see the repository after it becomes private.
- Bad, because forks made while the repository was public stay public.
- Bad, because a proprietary copy has little value while REA exists.
- Bad, because a private repository does not show the developer's work to the public.
- Bad, because standard GitHub-hosted runners in a private repository draw from the account's included compute usage. Self-hosted runners do not.

## Assumptions

- A proprietary copy of Run My Day has little value while REA exists.

## Sources

### [The MIT License – Open Source Initiative](https://opensource.org/license/mit)

Retrieved 2026-11-27.

- The MIT License lets anyone use, modify, distribute, and sell the software with minimal restrictions.

  > Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software …

- Third parties may reuse, modify, and commercially distribute the software.

  > to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software …

### [MIT License | Choose a License](https://choosealicense.com/licenses/mit/)

Retrieved 2026-12-07.

- The only condition of the MIT License is keeping the copyright and license notice.

  > A short and simple permissive license with conditions only requiring preservation of copyright and license notices.

### [GNU Affero General Public License v3.0](https://www.gnu.org/licenses/agpl-3.0.html)

Retrieved 2026-12-07.

- Anyone who runs a changed copy as a network service must offer its source code to the users of that service.

  > prominently offer all users interacting with it remotely through a computer network
  >
  > by providing access to the Corresponding Source from a network server at no charge

- The AGPL-3.0 License allows charging for the software.

  > You may charge any price or no price for each copy that you convey

### [GNU Affero General Public License v3.0 | Choose a License](https://choosealicense.com/licenses/agpl-3.0/)

Retrieved 2026-12-07.

- The AGPL-3.0 License requires disclosing the source, keeping the same license, and stating the changes.

  > Disclose source
  >
  > Same license
  >
  > State changes

### [About repositories](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories)

Retrieved 2026-12-07.

- Only people given access can see a private repository.

  > Private repositories are only accessible to you, people you explicitly share access with …

### [Setting repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)

Retrieved 2026-12-07.

- Forks made while the repository was public stay public.

  > Current forks will remain public and will be detached from this repository.

### [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Retrieved 2026-12-07.

- Standard GitHub-hosted runners are free in public repositories.

  > The use of standard GitHub-hosted runners is free: In public repositories …

- Standard GitHub-hosted runners in public repositories and self-hosted runners do not reduce the included compute usage.

  > The following usage remains free independently and does not reduce the included compute usage:
  >
  > Standard GitHub-hosted runners in public repositories.
  >
  > Self-hosted runners.

- Standard GitHub-hosted runners in a private repository draw from the included compute usage.

  > The following usage can draw from the same included compute usage:
  >
  > Standard GitHub-hosted runners for private or internal repositories …

### [Actions limits](https://docs.github.com/en/actions/reference/limits)

Retrieved 2026-11-27.

- Free GitHub Actions usage is subject to usage limits.

  > There are limits in GitHub Actions which you may hit as you scale up, some may be increased by contacting support.

### [GitHub Sponsors](https://github.com/sponsors)

Retrieved 2026-11-27.

- GitHub Sponsors accepts voluntary sponsorships for open source projects.

  > GitHub Sponsors allows the developer community to financially support the open source projects they depend on, directly on GitHub …
