# Shiroows — VPS Hosting Research

**Checked:** 2 December 2026  
**Use case:** One persistent Node.js Discord bot for an initial small deployment (roughly 1–4 servers), separate from GitHub Pages, Cloudflare Worker, and Supabase.

## Official plan comparison

| Provider and plan | vCPU | RAM | Storage | Published monthly price |
| --- | ---: | ---: | ---: | ---: |
| Biznet Gio NEO Lite SS 2.1 | 1 core | 2 GB | 60 GB SSD | Rp80,000 |
| Biznet Gio NEO Lite SS 2.2 | 2 cores | 2 GB | 60 GB SSD | Rp109,000 |
| Biznet Gio NEO Lite MS 4.2 | 2 cores | 4 GB | 60 GB SSD | Rp139,000 |
| IDCloudHost NVME 2 | 1 core | 2 GB | 30 GB NVMe | Rp180,000 |
| IDCloudHost NVME 4 | 2 cores | 4 GB | 80 GB NVMe | Rp360,000 |

Sources:
- [Biznet Gio official price list](https://www.biznetgio.com/en/pricelist)
- [Biznet Gio NEO Lite product page](https://www.biznetgio.com/product/neo-lite)
- [IDCloudHost official pricing](https://idcloudhost.com/pricing/)

Prices are provider-published figures found on 2 December 2026. Promotional pricing, tax, payment terms, stock, region selection, and checkout totals can change; confirm the final amount and data-centre location before ordering.

## Assessment

**Best value starting point:** Biznet Gio NEO Lite SS 2.1 at Rp80,000/month if the bot is still lightweight and the priority is minimizing monthly cost.

**More comfortable starting point:** Biznet Gio NEO Lite MS 4.2 at Rp139,000/month. The additional CPU and RAM provide more room for Discord.js, moderation logs, background jobs, and future modules. This is the safer default for the planned feature set, but actual use must be measured after deployment.

**Alternative:** IDCloudHost NVME 2 / NVME 4 offer NVMe storage and a higher published monthly price. Consider them if their support, region, storage performance, or purchasing terms suit the project better. On the published resource/price comparison alone, Biznet Gio NEO Lite is more economical.

## Deployment recommendation

- Ubuntu or Debian Linux image, x86_64.
- Node.js LTS compatible with the bot's dependencies.
- Keep the bot as a persistent service using systemd or PM2.
- Use a non-root service account and a firewall.
- Put Discord bot token and API credentials in environment variables.
- Add log rotation, periodic backups, and a basic external uptime check.
- Start with one bot process; do not add Redis or other services until the feature set needs them.
- Keep the website on GitHub Pages and public API on Cloudflare Worker. Do not pay for a second web host unless a concrete server-side web workload appears.

## Sizing note

The published vCPU/RAM figures are not a guarantee of Discord bot capacity. Guild count, enabled intents, cache strategy, log volume, embeds, scheduled jobs, and dependency footprint affect memory and CPU use. Record baseline and peak RAM/CPU for several days before scaling or choosing a larger plan.

No VPS has been purchased, provisioned, or connected to the repository as part of this research.
