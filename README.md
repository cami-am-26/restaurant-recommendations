# Restaurant recommendations

Quick restaurant reviews with photos, rated from 0 to 7, on a map of everywhere Cami has eaten.

**Live app:** https://restaurant-recommendations-three.vercel.app

**Status:** online with its first real review. The name is provisional.

## How the code is organized

The app is plain HTML, CSS and JavaScript, so there is nothing to install or build.

| File | What it does |
|---|---|
| `index.html`, `styles.css`, `app.js` | The app |
| `shared.js` | Database, login, photos and map. Both apps use the same copy |
| `config.js` | Public address and key of the database, and the links between the two apps |
| `vendor/` | Map and database libraries, and country shapes |
| `mockup/` | The original clickable mockup |

To run it on a computer, serve this folder with any web server, such as `npx serve`.

## Try the mockup

Download this repository and open [`mockup/index.html`](mockup/index.html) in a browser. Apart from Jack's Wife Freda, the sample reviews are invented, drawings stand in for photos, and anything you add stays in your browser.

## What it does

Cami can post a short review from a phone right after a meal: a photo or two, a rating and one line. For example:

> **Jack's Wife Freda**, New York
> **6/7**
> Great food. We got the steak and the limonada.

A restaurant does not need to belong to a trip, so places near home count too.

## Screens

- **Home:** the average rating, how many reviews got each score, number of restaurants, cities and countries, the 3 favorites and the latest review.
- **Discover:** a search bar with a switch between a photo feed and a map. Search by restaurant, city or dish, sort by newest or best rated, and filter by city. The same search and filters work in both views.
  - **Photos:** big photos with the rating on each one.
  - **Map:** a round pin with the rating for each restaurant, or the number of places when they are close together, and a strip of cards to swipe through.
- **Review:** the photos, rating and note, plus other restaurants in the same city.
- **Post or edit a review:** for the owner only.

## Colors

Strong orange and sand, plus chocolate and white. The app has a light and a dark version.

| Color | Light | Used for |
|---|---|---|
| Energy orange | `#ff6000` | Main buttons, active tab, map pins and ratings |
| Sand | `#f5e6cc` | Secondary buttons, form fields and the map's sea |
| White | `#ffffff` | Background and cards |
| Chocolate | `#3d2115` | Text, the search bar and the ratings summary |

## First version: the skeleton

The first version is the complete working app with the real content still to come. It includes:

- Home, Discover, single review and the form to post or edit a review.
- The owner login and the shared database.
- The final colors, in light and dark versions.
- Clear empty screens where there is no content yet. No invented content goes online.

One real example is loaded first, to check that everything works before adding more.

## What a review stores

| Item | Details |
|---|---|
| Restaurant | Name, city, country, map location and an optional Google Maps link |
| Rating | A whole number from 0 to 7 |
| Photos | Up to 2, joined side by side into one picture |
| Note | Optional, up to 200 characters |
| Date | Month and year; starts as the current month and can be changed for older meals |

## Rules

- Only the owner can post, edit or delete, after logging in.
- Anyone with the link can view and search without an account.
- Restaurant, city and rating are required.
- Ratings go from 0 to 7 in half points, such as 4.5.
- The two photos can swap sides.
- Photos are made smaller when uploaded, and their location data is removed.
- Faces are blurred before uploading when Cami asks for it. House numbers and exact addresses of places to stay are left out unless Cami wants them shown.
- Personal photos and content live in the app's database, never in this repository.
- Restaurant search will use OpenStreetMap data. If a place is missing, the owner can type its name and drop the pin.

## How content gets added

1. Cami sends the notes and photos in the Claude project, in Spanish or English and in any order.
2. Claude decides which app it belongs to, puts it in order and writes it in English.
3. If something is missing or unclear, Claude asks. Nothing is made up.
4. Cami checks it, and then Claude uploads it to the app.

**What to send for a review:** the restaurant and city (a Google Maps link helps), month and year, a rating from 0 to 7 (half points are fine), one or two lines and up to 2 photos.

Cami can also add content directly in the app after logging in.

## Planned tools

Everything should run on free plans.

| Tool | Used for |
|---|---|
| GitHub | Code |
| Supabase | Database, login and photos |
| Vercel | Putting the app online |
| OpenStreetMap | Map data and restaurant search |

The database setup for both apps is in the [Cami's Travels repository](https://github.com/cami-am-26/Camis-Travels), so there is only one copy.

## Connection with Cami's Travels

[Cami's Travels](https://github.com/cami-am-26/Camis-Travels) is a separate app with its own link. Both apps will share one Supabase project, with one owner login and one photo storage limit. A review could link to its city page in Cami's Travels, and that page could show the restaurants reviewed there.

## Next steps

- [x] Create the mockup
- [x] Create the repository
- [x] Add the mockup to this repository
- [x] Plan and approve the shared data and permissions for both apps
- [x] Create the database, permissions and photo space in Supabase
- [x] Create the owner login
- [x] Turn off new sign-ups in Supabase
- [x] Build the skeleton of this app using the same data
- [x] Load the first real review as a test
- [x] Publish on Vercel
- [ ] Test on a phone
- [ ] Add the other reviews little by little
