# WattWatch — Design

## Identity: warm solar editorial

- **Palette:** ivory ground `#FFF9EE`, sunflower amber `#F2A007` as the one strong theme color, charcoal ink `#26221C`, sky accent `#2E7FA8` reserved for standby/phantom data, soft amber and ivory tints for surfaces.
- **Display font:** Bricolage Grotesque (600/800) via `@expo-google-fonts/bricolage-grotesque` — chunky editorial grotesque for headlines, the hero number and big figures.
- **Layout structure:** typographic hero — a huge monthly cost number under concentric sun arcs in the top right, no photo hero. Horizontal energy bars are the recurring data motif. Left rail navigation on wide screens (840px and up), warm ivory bottom bar with a rising amber sun marker on phones.
- **Card shape:** warm editorial panels, 28px radius, with a sunrise notch on the top edge; two-layer frosted glass for the hero and profile cards.
- **Refresh motif:** sun rising with rays charging — the header sun icon rises and brightens while refreshing; native pull to refresh uses the same amber tint.
- **Buttons:** fully round pills, amber gradient primary with glow shadow and charcoal text, frosted ghost secondary; every tappable springs to 0.95 on press with a light haptic on primary actions; chips pop when selected.

## Distinctness

- Not a deep teal blueprint schematic with gauge rings and a bottom dock; no grid ground, no dashed measure lines, no circular gauges.
- Not a cream/coral ticket with top segmented tabs; no ticket perforations, no segmented control, different display font, different navigation.
- WattWatch reads as a sunny editorial money tool: ivory and amber, sun arcs, horizontal bars, sky blue only where phantom load is meant.

## Screen inventory (full flow)

1. **Welcome** — sun mark, bold display headline, exactly four options: Continue with Google; Create account (display name, email, password, confirm with match check); Log in with Forgot password reset flow; Continue without an account (guest, per visit only). Disclaimer at the foot.
2. **Home** — hero monthly cost number, kWh and appliance count, DEMO badge when demo data shows; phantom load card; top 5 energy hogs as horizontal bars (amber running, sky standby tail) with per appliance detail; editable rate steppers with save to history; remove demo card; disclaimer. Empty state routes to Appliances.
3. **Appliances** — add/edit form (name, room chips plus free text, watts, hours per day and days per month steppers, standby watts) with validation errors and success notice in place; all appliances ranked biggest cost first with bars, monthly kWh, standby cost, DEMO badges, edit and remove.
4. **Actions** — saved so far hero, refresh ideas button, to do checklist with estimated monthly saving per action, done list with dates; marking done writes history.
5. **Coach** — kind chips (Biggest hog, Savings plan, Landlord message), optional note, ask button with bouncing dots loading, result card with LIVE or DEMO badge and tips; free question box with its own answer card; demo note and disclaimer.
6. **History** — savings actions finished, then activity newest first with kind icons, dates and times; clear history.
7. **Profile/Settings** — signed in profile (picture, email, sign in method, display name edit, picture change, password reset for password accounts, sign out) or guest account card routing to Welcome; data counts, demo remove/restore, history links, help link, version read from app config, disclaimer.
8. **Help** — FAQ cards: the math, finding watts and rate, phantom load, estimate vs bill, demo data, advice limits; coach note and disclaimer.
9. **States** — empty states on Home, Appliances, Actions and History each with a next step; form validation errors inline; coach loading dots; auth errors and reset confirmation on Welcome; success notices where the user is looking.

## Animation plan

- Screen transitions fade; cards rise in with staggered Reanimated springs (70ms steps).
- Press states spring scale to 0.95 with overshoot settle; chips pop to 1.1 when selected.
- Refresh: sun icon rises, scales and brightens in a loop while active; content settles back with the card stagger.
- Energy bars are static-width data (honest proportions), entering with their card rise so motion never distorts the numbers.
- Primary actions fire a light haptic on mobile, silent on web.

## Responsive plan

Breakpoints in `lib/theme.ts`: under 600 compact phone (360/390/430), 600 to 840 foldable folded with wider cap, 840 to 1280 tablet/unfolded with left rail and two pane rows, 1280 and up desktop shell. No horizontal scrolling except chip rows; tap targets at least 44px; content max width grows 680 / 1020 / 1160.

## Visual self-check (quality + distinctness per screen)

- **Welcome:** bold display headline, one amber primary, generous whitespace — premium; sun mark and ivory ground cannot be mistaken for a teal schematic or coral ticket. Pass.
- **Home:** huge cost number as data hero, sun arcs, horizontal bars, sky phantom card — editorial and distinct; few elements per screen. Pass.
- **Appliances:** form first, ranked bars below, room chips pill shaped — same solar system, no gauge rings anywhere. Pass.
- **Actions:** checklist with sun amber saving figures and green done state; distinct from a ticket list. Pass.
- **Coach:** chip selector plus glass result card with LIVE/DEMO badge; plain words front and center. Pass.
- **History/Profile/Help:** consistent cards, notch motif, left rail on wide; profile glass card keeps the two-layer glass rule. Pass.
