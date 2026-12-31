# Restaurant recommendations

Quick restaurant reviews with photos, rated from 0 to 7, on a map of everywhere Cami has eaten.

**Status:** there is a clickable mockup. The real app is not built yet, and the name is provisional.

## Try the mockup

Download this repository and open [`mockup/index.html`](mockup/index.html) in a browser. Apart from Jack's Wife Freda, the sample reviews are invented, drawings stand in for photos, and anything you add stays in your browser.

## What it does

Cami can post a short review from a phone right after a meal: a photo or two, a rating and one line. For example:

> **Jack's Wife Freda**, New York
> **6/7**
> Great food. We got the steak and the limonada.

A restaurant does not need to belong to a trip, so places near home count too.

## Screens

- **Home:** number of restaurants, cities and countries, the average rating, how many reviews got each score, the 3 favorites and the latest review.
- **Reviews:** a feed with big photos, sorted by newest or best and filtered by city. Search by restaurant, city or dish.
- **Review:** the photos, rating and note, plus other restaurants in the same city.
- **Map:** pins show the rating, or the number of places when there are several.
- **Post or edit a review:** for the owner only.

## Colors

Citrus orange with natural neutrals, plus chocolate and cream. The app has a light and a dark version.

| Color | Light | Used for |
|---|---|---|
| Citrus orange | `#ff7a1a` | Main buttons, map pins and rating bars |
| Dark orange | `#b04408` | Rating numbers and other orange text, so they are easy to read |
| Sand | `#f2dfc0` | Background |
| Cream | `#fffaf0` | Cards and land on the map |
| Chocolate | `#3d2115` | Text and the ratings summary |

## What a review stores

| Item | Details |
|---|---|
| Restaurant | Name, city, country and map location |
| Rating | A whole number from 0 to 7 |
| Photos | Up to 2, joined side by side into one picture |
| Note | Optional, up to 200 characters |
| Date | Filled in automatically; shown as month and year |

## Rules

- Only the owner can post, edit or delete, after logging in.
- Anyone with the link can view and search without an account.
- Restaurant, city and rating are required.
- The two photos can swap sides.
- Photos are made smaller when uploaded, and their location data is removed.
- Restaurant search will use OpenStreetMap data. If a place is missing, the owner can type its name and drop the pin.

## Planned tools

Everything should run on free plans.

| Tool | Used for |
|---|---|
| GitHub | Code |
| Supabase | Database, login and photos |
| Vercel | Putting the app online |
| OpenStreetMap | Map data and restaurant search |

## Connection with Cami's Travels

[Cami's Travels](https://github.com/cami-am-26/Camis-Travels) is a separate app with its own link. Both apps will share one Supabase project, with one owner login and one photo storage limit. A review could link to its city page in Cami's Travels, and that page could show the restaurants reviewed there.

## Next steps

- [x] Create the mockup
- [x] Create the repository
- [x] Add the mockup to this repository
- [ ] Plan the shared data and permissions for both apps, and approve them before creating anything in Supabase
- [ ] Build Cami's Travels first
- [ ] Build this app using the same data
- [ ] Publish on Vercel and test on a phone
- [ ] Add the real reviews
