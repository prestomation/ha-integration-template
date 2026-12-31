# Installation

Install Example Integration through Home Assistant Marketplace, or copy it into your
configuration by hand.

## Install with Marketplace

1. Go to **Settings** > **Marketplace**.
2. Add the repository URL as a custom repository of the type **Integration**.
3. Find **Example Integration** and install it.
4. Restart Home Assistant.

With Home Assistant before 2026.11, install it with [HACS](https://hacs.xyz/).

## Install by hand

1. Download `example_integration.zip` from the latest GitHub release.
2. Unzip it into `config/custom_components/example_integration/`.
3. Restart Home Assistant.

## Add the integration

1. Go to **Settings** > **Devices & services**.
2. Select **Add integration** and find **Example Integration**.
3. Confirm the dialog.

The integration accepts 1 config entry. After setup, the panel shows in the sidebar and
the card shows in the card picker of each dashboard.

## Beta versions

A beta version is a GitHub pre-release. To install one, open the integration in Marketplace.
In the ⋮ menu, turn on **Include pre-releases**. Then select **Install another version** in
the same menu.
