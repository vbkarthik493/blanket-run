# Blanket Run

Real-time winter donation coordination platform preventing double-claims and mid-route shelter changes—built with **AWS Amplify**, **AWS Lambda**, **Amazon DynamoDB**, **API Gateway**, and **Google Maps**.

**Live App:** https://blanket-run-un19zm.amplify.app

---

## Problem & Solution

During winter drives, donations often get duplicated at the same shelter while urgent locations run short, and volunteers waste trips due to outdated pickup info. **Blanket Run** solves this with role-based portals for **Donors**, **Volunteers**, and **Shelters / Need Help** accounts backed by real-time AWS serverless APIs and live location routing.

---

## Key Features

### Donor Portal
* **Personal donation tracking:** Donors see only their own submitted bundles (filtered by account ownership) with pickup PINs and clean empty states.
* **Collection Points map:** Real-time **Open Now / Closing Soon / Closed** status badges based on each hub's operating hours (updated every 30 seconds).
* **Accurate distances & directions:** Multi-step geocoding with GPS/address fallbacks, Haversine distance calculation, nearest-first sorting, and direct Google Maps route links.

### Volunteer Portal
* **100 km proximity filter:** Available pickups are filtered to within **100 km** of the volunteer's GPS or saved profile address, sorted nearest first.
* **Claim & Route tracking:** Volunteers only see their own claimed routes and real-time counts (`Awaiting Pickup`, `In Progress`, `Completed Deliveries`) with pickup PIN verification.
* **Zero double-claims:** Claiming a bundle assigns it to the volunteer and updates status in DynamoDB.

### Need Help / Shelter Portal
* **Private request management:** Shelters and individuals view only their own requests and real fulfillment counts.
* **Live delivery tracking:** Linked bundle status and route directions auto-refresh every **15 seconds** on both the Dashboard and My Requests pages.
* **Priority & inventory visibility:** Track urgent winter item needs (`Blankets`, `Jackets`) with live delivery progress.

---

## Architecture & Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS |
| **Hosting & CI/CD** | AWS Amplify Gen3 (`production` auto-deployed from `main`) |
| **Backend Compute** | AWS Lambda (`Node.js`, ES Modules, `index.mjs`) |
| **API Layer** | Amazon API Gateway (`ap-south-1`) |
| **Database** | Amazon DynamoDB (`ap-south-1`, Mumbai) |
| **Maps & Location** | Google Maps Directions URLs, Browser Geolocation API, OpenStreetMap Nominatim fallback |

### Core Backend Handlers (`backend/`)
* `addBundle` — Creates donation bundles and saves donor ownership (`donorId`, `donorEmail`).
* `claimBundle` — Assigns available bundles to a volunteer (`volunteerId`, `volunteerEmail`) and links them to shelter requests.
* `addShelter` — Creates winter item requests with requester ownership.

---

## Local Development

### Prerequisites
* Node.js 18+ and npm
* An AWS account with API Gateway, Lambda, and DynamoDB configured in `ap-south-1`

### Setup
```bash
git clone https://github.com/vbkarthik493/blanket-run.git
cd blanket-run/frontend
npm install
