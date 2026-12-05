# File map

Each spec section and the files it owns. Every file of the app appears once. A Phase 2 step fills only the files of its section (expo-react-native skill, §2).

Spec: https://claude.ai/artifact/7BoGsM4JGuivSdhxGntzb1 · Contract: Référence, Architecture tab, « Contrat API — Refonte RN ».

Kinds: route (`src/app`), screen (`src/screens`), feature (`src/features`), component, test, e2e (Maestro), other.

## Common rules

Shared rules: envelope and ApiError (code from the API), four data states, offline banner, toast, theme tokens, formatting, session-aware navigation.

| File                                                 | Kind      |
| ---------------------------------------------------- | --------- |
| `src/api/fetcher.test.ts`                            | test      |
| `src/api/fetcher.ts`                                 | other     |
| `src/api/query-client.ts`                            | other     |
| `src/app/(private)/_layout.tsx`                      | route     |
| `src/app/(public)/_layout.tsx`                       | route     |
| `src/app/+not-found.tsx`                             | route     |
| `src/app/+native-intent.tsx`                         | route     |
| `src/app/_layout.tsx`                                | route     |
| `src/components/avatar.tsx`                          | component |
| `src/components/button.tsx`                          | component |
| `src/components/card.tsx`                            | component |
| `src/components/chip.tsx`                            | component |
| `src/components/code-boxes.tsx`                      | component |
| `src/components/dialog.tsx`                          | component |
| `src/components/operator-badge.tsx`                  | component |
| `src/components/operator-choices.tsx`                | component |
| `src/components/empty-state.tsx`                     | component |
| `src/components/error-state.tsx`                     | component |
| `src/components/icon.tsx`                            | component |
| `src/components/list-row.tsx`                        | component |
| `src/components/money.tsx`                           | component |
| `src/components/money-list.tsx`                      | component |
| `src/components/nudge.tsx`                           | component |
| `src/components/number-pad.tsx`                      | component |
| `src/components/offline-banner.test.tsx`             | test      |
| `src/components/offline-banner.tsx`                  | component |
| `src/components/pill-filters.tsx`                    | component |
| `src/components/placeholder-screen.tsx`              | component |
| `src/components/progress-bar.tsx`                    | component |
| `src/components/query-state.test.tsx`                | test      |
| `src/components/query-state.tsx`                     | component |
| `src/components/screen.tsx`                          | component |
| `src/components/shot-tile.tsx`                       | component |
| `src/components/sheet.test.tsx`                      | test      |
| `src/components/sheet.tsx`                           | component |
| `src/components/skeleton.tsx`                        | component |
| `src/components/stepper.tsx`                         | component |
| `src/components/text.tsx`                            | component |
| `src/components/toast.test.tsx`                      | test      |
| `src/components/toast.tsx`                           | component |
| `src/features/errors/messages.test.ts`               | test      |
| `src/features/errors/messages.ts`                    | feature   |
| `src/features/errors/wording.test.ts`                | test      |
| `src/features/network/online-manager.ts`             | feature   |
| `src/features/network/use-is-online.ts`              | feature   |
| `src/features/preferences/preferences-store.ts`      | feature   |
| `src/features/preferences/preferences-store.test.ts` | test      |
| `src/features/vehicles/labels.ts`                    | feature   |
| `src/lib/format.test.ts`                             | test      |
| `src/lib/format.ts`                                  | other     |
| `src/lib/links.ts`                                   | other     |
| `src/lib/of-name.ts`                                 | other     |
| `src/lib/of-name.test.ts`                            | test      |
| `src/screens/rental-detail/return-car-button.tsx`    | component |
| `src/screens/rental-detail/rental-summary.tsx`       | component |
| `src/lib/not-implemented.ts`                         | other     |
| `src/lib/phone.test.ts`                              | test      |
| `src/lib/phone.ts`                                   | other     |
| `src/lib/secure-storage.ts`                          | other     |
| `src/screens/not-found/index.tsx`                    | screen    |
| `src/theme/index.ts`                                 | other     |
| `src/theme/tokens.ts`                                | other     |

## 1. Opening and visitor home

Opening (splash, location), visitor and signed-in home: banner, action rounds, rental lists.

| File                                                 | Kind    |
| ---------------------------------------------------- | ------- |
| `.maestro/01-opening-and-home.yaml`                  | e2e     |
| `src/app/(public)/index.tsx`                         | route   |
| `src/app/(public)/location-intro.tsx`                | route   |
| `src/features/home/home-banner.test.ts`              | test    |
| `src/features/home/home-banner.ts`                   | feature |
| `src/features/home/rental-groups.ts`                 | feature |
| `src/features/home/rentals-round-count.ts`           | feature |
| `src/features/home/use-free-vehicles-count.ts`       | feature |
| `src/features/home/use-home-rentals.ts`              | feature |
| `src/features/location/use-device-location.ts`       | feature |
| `src/features/monitoring/monitoring.ts`              | feature |
| `src/features/monitoring/monitoring.test.ts`         | test    |
| `src/features/monitoring/mutation-events.ts`         | feature |
| `src/features/monitoring/use-screen-tracking.ts`     | feature |
| `src/features/startup/use-startup.ts`                | feature |
| `src/screens/home/action-rounds.tsx`                 | screen  |
| `src/screens/home/home-banner.tsx`                   | screen  |
| `src/screens/home/home-header.tsx`                   | screen  |
| `src/screens/home/home-panel.tsx`                    | screen  |
| `src/screens/home/home.test.tsx`                     | test    |
| `src/screens/home/index.tsx`                         | screen  |
| `src/screens/home/rental-sections.tsx`               | screen  |
| `src/screens/location-intro/index.tsx`               | screen  |
| `src/screens/location-intro/location-intro.test.tsx` | test    |

## 2. Find a car

| File                                                 | Kind    |
| ---------------------------------------------------- | ------- |
| `.maestro/02-find-a-car.yaml`                        | e2e     |
| `src/app/(public)/cars/[id].tsx`                     | route   |
| `src/app/(public)/search/filters.tsx`                | route   |
| `src/app/(public)/search/index.tsx`                  | route   |
| `src/app/(public)/search/when.tsx`                   | route   |
| `src/app/(public)/search/where.tsx`                  | route   |
| `src/features/search/day-choices.test.ts`            | test    |
| `src/features/search/day-choices.ts`                 | feature |
| `src/features/search/search-params.ts`               | feature |
| `src/features/search/search-store.ts`                | feature |
| `src/features/search/use-place-search.ts`            | feature |
| `src/features/search/use-vehicle-page.ts`            | feature |
| `src/features/search/use-vehicle-search.ts`          | feature |
| `src/screens/car/car.test.tsx`                       | test    |
| `src/screens/car/index.tsx`                          | screen  |
| `src/screens/car/offer-choice.tsx`                   | screen  |
| `src/screens/filters-sheet/filters-sheet.test.tsx`   | test    |
| `src/screens/filters-sheet/index.tsx`                | screen  |
| `src/screens/search-results/index.tsx`               | screen  |
| `src/screens/search-results/search-header.tsx`       | screen  |
| `src/screens/search-results/search-results.test.tsx` | test    |
| `src/screens/search-results/sort-chips.tsx`          | screen  |
| `src/screens/search-results/vehicle-card.tsx`        | screen  |
| `src/screens/when-sheet/day-tiles.tsx`               | screen  |
| `src/screens/when-sheet/index.tsx`                   | screen  |
| `src/screens/when-sheet/month-calendar.tsx`          | screen  |
| `src/screens/when-sheet/when-sheet.test.tsx`         | test    |
| `src/screens/where-sheet/index.tsx`                  | screen  |
| `src/screens/where-sheet/use-current-place.ts`       | screen  |
| `src/screens/where-sheet/where-sheet.test.tsx`       | test    |

## 3. Sign in, create an account

| File                                                     | Kind      |
| -------------------------------------------------------- | --------- |
| `.maestro/03-sign-in.yaml`                               | e2e       |
| `src/app/(auth)/_layout.tsx`                             | route     |
| `src/app/(auth)/choose-pin.tsx`                          | route     |
| `src/app/(auth)/phone.tsx`                               | route     |
| `src/app/(auth)/pin.tsx`                                 | route     |
| `src/app/(auth)/profile.tsx`                             | route     |
| `src/app/(auth)/sms-code.tsx`                            | route     |
| `src/app/(private)/biometrics.tsx`                       | route     |
| `src/app/unlock.tsx`                                     | route     |
| `src/components/back-button.tsx`                         | component |
| `src/components/bottom-actions.tsx`                      | component |
| `src/features/auth/auth-flow-store.ts`                   | feature   |
| `src/features/auth/biometrics.ts`                        | feature   |
| `src/features/auth/messages.ts`                          | feature   |
| `src/features/auth/pin-rules.test.ts`                    | test      |
| `src/features/auth/pin-rules.ts`                         | feature   |
| `src/features/auth/use-phone-status.ts`                  | feature   |
| `src/features/auth/use-request-otp.ts`                   | feature   |
| `src/features/auth/use-reset-pin.ts`                     | feature   |
| `src/features/auth/use-sign-in.ts`                       | feature   |
| `src/features/auth/use-sign-up.ts`                       | feature   |
| `src/features/auth/use-verify-otp.ts`                    | feature   |
| `src/features/session/session-api.ts`                    | feature   |
| `src/features/session/session-store.ts`                  | feature   |
| `src/features/session/close-overlays.ts`                 | feature   |
| `src/features/session/use-sign-out.ts`                   | feature   |
| `src/screens/biometrics-offer/biometrics-offer.test.tsx` | test      |
| `src/screens/biometrics-offer/index.tsx`                 | screen    |
| `src/screens/choose-pin/choose-pin.test.tsx`             | test      |
| `src/screens/choose-pin/index.tsx`                       | screen    |
| `src/screens/phone/country-picker.tsx`                   | screen    |
| `src/screens/phone/index.tsx`                            | screen    |
| `src/screens/phone/phone.test.tsx`                       | test      |
| `src/screens/pin-sign-in/index.tsx`                      | screen    |
| `src/screens/pin-sign-in/pin-sign-in.test.tsx`           | test      |
| `src/screens/profile-type/index.tsx`                     | screen    |
| `src/screens/profile-type/profile-type.test.tsx`         | test      |
| `src/screens/sms-code/index.tsx`                         | screen    |
| `src/screens/sms-code/sms-code.test.tsx`                 | test      |

## 4. Rent a car

| File                                                     | Kind    |
| -------------------------------------------------------- | ------- |
| `.maestro/04-rent-and-pay.yaml`                          | e2e     |
| `src/app/(private)/rentals/[id]/approved.tsx`            | route   |
| `src/app/(private)/rentals/[id]/checkout.tsx`            | route   |
| `src/app/(private)/rentals/[id]/code.tsx`                | route   |
| `src/app/(private)/rentals/[id]/paid.tsx`                | route   |
| `src/app/(private)/rentals/[id]/pay.tsx`                 | route   |
| `src/app/(private)/rentals/[id]/rate.tsx`                | route   |
| `src/app/(private)/request/identity.tsx`                 | route   |
| `src/features/payments/payment-methods.ts`               | feature |
| `src/features/payments/use-payment-status.ts`            | feature |
| `src/features/payments/use-start-payment.ts`             | feature |
| `src/features/rentals/messages.ts`                       | feature |
| `src/features/rentals/rental-request.ts`                 | feature |
| `src/features/rentals/use-rate-rental.ts`                | feature |
| `src/features/rentals/use-request-rental.test.ts`        | test    |
| `src/features/rentals/use-request-rental.ts`             | feature |
| `src/features/rentals/use-update-rental-status.ts`       | feature |
| `src/screens/approved-dialog/approved-dialog.test.tsx`   | test    |
| `src/screens/approved-dialog/index.tsx`                  | screen  |
| `src/screens/checkout/checkout.test.tsx`                 | test    |
| `src/screens/checkout/index.tsx`                         | screen  |
| `src/features/payments/pending-checkout.ts`              | feature |
| `src/features/payments/pending-checkout.test.ts`         | test    |
| `src/screens/pay-sheet/index.tsx`                        | screen  |
| `src/screens/pay-sheet/pay-sheet.test.tsx`               | test    |
| `src/screens/payment-result/index.tsx`                   | screen  |
| `src/screens/payment-result/payment-result.test.tsx`     | test    |
| `src/screens/rate-sheet/index.tsx`                       | screen  |
| `src/screens/rate-sheet/rate-sheet.test.tsx`             | test    |
| `src/screens/request-identity/index.tsx`                 | screen  |
| `src/screens/request-identity/request-identity.test.tsx` | test    |
| `src/screens/show-code/index.tsx`                        | screen  |
| `src/screens/show-code/show-code.test.tsx`               | test    |

## 5. My rentals and my payments

| File                                                 | Kind    |
| ---------------------------------------------------- | ------- |
| `.maestro/05-my-rentals-and-payments.yaml`           | e2e     |
| `src/app/(private)/payments/[id].tsx`                | route   |
| `src/app/(private)/payments/index.tsx`               | route   |
| `src/app/(private)/rentals/[id]/index.tsx`           | route   |
| `src/app/(private)/rentals/index.tsx`                | route   |
| `src/features/network/app-focus.ts`                  | feature |
| `src/features/payments/messages.ts`                  | feature |
| `src/features/payments/payment-labels.ts`            | feature |
| `src/features/payments/use-download-receipt.ts`      | feature |
| `src/features/payments/use-my-payments.ts`           | feature |
| `src/features/rentals/rental-filters.test.ts`        | test    |
| `src/features/rentals/rental-filters.ts`             | feature |
| `src/features/rentals/rental-labels.ts`              | feature |
| `src/features/rentals/use-my-rentals.ts`             | feature |
| `src/lib/share-file.ts`                              | other   |
| `src/screens/my-payments/index.tsx`                  | screen  |
| `src/screens/my-payments/my-payments.test.tsx`       | test    |
| `src/screens/my-rentals/index.tsx`                   | screen  |
| `src/screens/my-rentals/my-rentals.test.tsx`         | test    |
| `src/screens/my-rentals/rental-row.tsx`              | screen  |
| `src/screens/payment-detail/index.tsx`               | screen  |
| `src/screens/payment-detail/payment-detail.test.tsx` | test    |
| `src/screens/rental-detail/index.tsx`                | screen  |
| `src/screens/rental-detail/rental-detail.test.tsx`   | test    |

## 6. Put your car on GoO

| File                                                             | Kind      |
| ---------------------------------------------------------------- | --------- |
| `.maestro/06-add-a-car.yaml`                                     | e2e       |
| `src/app/(private)/vehicles/new/_layout.tsx`                     | route     |
| `src/app/(private)/vehicles/new/car.tsx`                         | route     |
| `src/app/(private)/vehicles/new/identity.tsx`                    | route     |
| `src/app/(private)/vehicles/new/location.tsx`                    | route     |
| `src/app/(private)/vehicles/new/payout.tsx`                      | route     |
| `src/app/(private)/vehicles/new/photos.tsx`                      | route     |
| `src/app/(private)/vehicles/new/price.tsx`                       | route     |
| `src/components/step-header.tsx`                                 | component |
| `src/features/images/compress-image.ts`                          | feature   |
| `src/features/images/upload-file.ts`                             | feature   |
| `src/features/vehicles/brands.ts`                                | feature   |
| `src/features/vehicles/new-vehicle-store.ts`                     | feature   |
| `src/features/vehicles/use-create-vehicle.ts`                    | feature   |
| `src/features/vehicles/use-owner-price-preview.ts`               | feature   |
| `src/features/vehicles/use-upload-vehicle-photo.ts`              | feature   |
| `src/screens/new-vehicle-identity/index.tsx`                     | screen    |
| `src/screens/new-vehicle-identity/new-vehicle-identity.test.tsx` | test      |
| `src/screens/vehicle-car/brand-model-picker.tsx`                 | screen    |
| `src/screens/vehicle-car/index.tsx`                              | screen    |
| `src/screens/vehicle-car/vehicle-car.test.tsx`                   | test      |
| `src/screens/vehicle-location/index.tsx`                         | screen    |
| `src/screens/vehicle-location/vehicle-location.test.tsx`         | test      |
| `src/screens/vehicle-payout/index.tsx`                           | screen    |
| `src/screens/vehicle-payout/vehicle-payout.test.tsx`             | test      |
| `src/screens/vehicle-photos/index.tsx`                           | screen    |
| `src/screens/vehicle-photos/photo-slot.tsx`                      | screen    |
| `src/screens/vehicle-photos/vehicle-photos.test.tsx`             | test      |
| `src/screens/vehicle-price/index.tsx`                            | screen    |
| `src/screens/vehicle-price/price-preview.tsx`                    | screen    |
| `src/screens/vehicle-price/vehicle-price.test.tsx`               | test      |

## 7. Manage your cars

| File                                                   | Kind    |
| ------------------------------------------------------ | ------- |
| `.maestro/07-manage-cars.yaml`                         | e2e     |
| `src/app/(private)/vehicles/[id]/availability.tsx`     | route   |
| `src/app/(private)/vehicles/[id]/details.tsx`          | route   |
| `src/app/(private)/vehicles/[id]/index.tsx`            | route   |
| `src/app/(private)/vehicles/[id]/location.tsx`         | route   |
| `src/app/(private)/vehicles/[id]/payout.tsx`           | route   |
| `src/app/(private)/vehicles/[id]/photos.tsx`           | route   |
| `src/app/(private)/vehicles/[id]/price.tsx`            | route   |
| `src/app/(private)/vehicles/index.tsx`                 | route   |
| `src/features/vehicles/availability-shortcuts.test.ts` | test    |
| `src/features/vehicles/availability-shortcuts.ts`      | feature |
| `src/features/vehicles/messages.ts`                    | feature |
| `src/features/vehicles/use-delete-vehicle.ts`          | feature |
| `src/features/vehicles/use-my-vehicles.ts`             | feature |
| `src/features/vehicles/use-owner-vehicle.ts`           | feature |
| `src/features/vehicles/use-update-availability.ts`     | feature |
| `src/features/vehicles/use-update-vehicle.ts`          | feature |
| `src/screens/availability/availability-calendar.tsx`   | screen  |
| `src/screens/availability/availability.test.tsx`       | test    |
| `src/screens/availability/index.tsx`                   | screen  |
| `src/screens/my-vehicles/earn-intro.tsx`               | screen  |
| `src/screens/my-vehicles/index.tsx`                    | screen  |
| `src/screens/my-vehicles/my-vehicles.test.tsx`         | test    |
| `src/screens/my-vehicles/vehicle-row.tsx`              | screen  |
| `src/screens/owner-vehicle/edit-screen.tsx`            | screen  |
| `src/screens/owner-vehicle/index.tsx`                  | screen  |
| `src/screens/owner-vehicle/owner-vehicle.test.tsx`     | test    |

## 8. Answer requests and hand over the keys

| File                                                | Kind    |
| --------------------------------------------------- | ------- |
| `.maestro/08-answer-and-hand-over.yaml`             | e2e     |
| `src/app/(private)/owner-rentals/[id]/handover.tsx` | route   |
| `src/app/(private)/owner-rentals/[id]/index.tsx`    | route   |
| `src/app/(private)/requests/index.tsx`              | route   |
| `src/features/rentals/use-answer-request.ts`        | feature |
| `src/features/rentals/use-validate-code.ts`         | feature |
| `src/screens/handover/handover.test.tsx`            | test    |
| `src/screens/handover/index.tsx`                    | screen  |
| `src/screens/owner-rental/index.tsx`                | screen  |
| `src/screens/owner-rental/owner-rental.test.tsx`    | test    |
| `src/screens/requests/index.tsx`                    | screen  |
| `src/screens/requests/request-row.tsx`              | screen  |
| `src/screens/requests/requests.test.tsx`            | test    |

## 9. My earnings

| File                                                 | Kind    |
| ---------------------------------------------------- | ------- |
| `.maestro/09-earnings.yaml`                          | e2e     |
| `src/app/(private)/earnings/[id].tsx`                | route   |
| `src/app/(private)/earnings/index.tsx`               | route   |
| `src/features/payments/use-earnings.ts`              | feature |
| `src/screens/earning-detail/earning-detail.test.tsx` | test    |
| `src/screens/earning-detail/index.tsx`               | screen  |
| `src/screens/earnings/earnings.test.tsx`             | test    |
| `src/screens/earnings/index.tsx`                     | screen  |

## 10. My account

| File                                                         | Kind    |
| ------------------------------------------------------------ | ------- |
| `.maestro/10-account.yaml`                                   | e2e     |
| `src/app/(private)/account/identity.tsx`                     | route   |
| `src/app/(private)/account/index.tsx`                        | route   |
| `src/app/(private)/account/payout-accounts/index.tsx`        | route   |
| `src/app/(private)/account/payout-accounts/new.tsx`          | route   |
| `src/app/(private)/account/payout-accounts/[id]/index.tsx`   | route   |
| `src/app/(private)/account/payout-accounts/[id]/edit.tsx`    | route   |
| `src/app/(private)/account/pin.tsx`                          | route   |
| `src/features/account/display-name.ts`                       | feature |
| `src/features/account/messages.ts`                           | feature |
| `src/features/account/use-change-pin.ts`                     | feature |
| `src/features/account/use-me.ts`                             | feature |
| `src/features/account/use-payout-accounts.ts`                | feature |
| `src/features/account/use-send-identity.ts`                  | feature |
| `src/screens/account/account.test.tsx`                       | test    |
| `src/screens/account/identity-reminder.tsx`                  | screen  |
| `src/screens/account/index.tsx`                              | screen  |
| `src/screens/change-pin/change-pin.test.tsx`                 | test    |
| `src/screens/change-pin/index.tsx`                           | screen  |
| `src/screens/identity/identity.test.tsx`                     | test    |
| `src/screens/identity/index.tsx`                             | screen  |
| `src/screens/new-payout-account/index.tsx`                   | screen  |
| `src/screens/new-payout-account/edit.tsx`                    | screen  |
| `src/screens/new-payout-account/new-payout-account.test.tsx` | test    |
| `src/screens/payout-accounts/index.tsx`                      | screen  |
| `src/screens/payout-account/index.tsx`                       | screen  |
| `src/screens/payout-accounts/payout-accounts.test.tsx`       | test    |

## 11. Highway code

| File                                               | Kind    |
| -------------------------------------------------- | ------- |
| `.maestro/11-highway-code.yaml`                    | e2e     |
| `src/app/(public)/quiz/index.tsx`                  | route   |
| `src/app/(public)/quiz/questions.tsx`              | route   |
| `src/app/(public)/quiz/result.tsx`                 | route   |
| `src/features/quiz/questions.ts`                   | feature |
| `src/features/quiz/quiz-store.ts`                  | feature |
| `src/features/quiz/road-signs.ts`                  | feature |
| `src/screens/quiz-intro/index.tsx`                 | screen  |
| `src/screens/quiz-intro/quiz-intro.test.tsx`       | test    |
| `src/screens/quiz-question/index.tsx`              | screen  |
| `src/screens/quiz-question/quiz-illustration.tsx`  | screen  |
| `src/screens/quiz-question/quiz-question.test.tsx` | test    |
| `src/screens/quiz-result/index.tsx`                | screen  |
| `src/screens/quiz-result/quiz-result.test.tsx`     | test    |

## 12. Notifications and badge

| File                                                           | Kind      |
| -------------------------------------------------------------- | --------- |
| `.maestro/12-notifications.yaml`                               | e2e       |
| `src/api/socket.test.ts`                                       | test      |
| `src/api/socket.ts`                                            | other     |
| `src/app/(public)/reminder.tsx`                                | route     |
| `src/components/in-app-banner.test.tsx`                        | test      |
| `src/components/in-app-banner.tsx`                             | component |
| `src/features/notifications/badge.test.tsx`                    | test      |
| `src/features/notifications/badge.ts`                          | feature   |
| `src/features/notifications/notification-routes.test.tsx`      | test      |
| `src/features/notifications/notification-routes.ts`            | feature   |
| `src/features/notifications/push.test.tsx`                     | test      |
| `src/features/notifications/push.ts`                           | feature   |
| `src/features/notifications/use-navigation-ready.ts`           | feature   |
| `src/features/notifications/use-notification-routing.ts`       | feature   |
| `src/features/notifications/use-notification-routing.test.tsx` | test      |
| `src/features/notifications/use-pending-reminder.ts`           | feature   |
| `src/features/notifications/use-push-token.ts`                 | feature   |
| `src/features/realtime/use-realtime.test.tsx`                  | test      |
| `src/features/realtime/use-realtime.ts`                        | feature   |
| `src/screens/pending-reminder/index.tsx`                       | screen    |
| `src/screens/pending-reminder/pending-reminder.test.tsx`       | test      |
| `src/app/(private)/notifications-intro.tsx`                    | route     |
| `src/features/notifications/notifications-offer-store.ts`      | feature   |
| `src/features/notifications/use-notifications-offer.ts`        | feature   |
| `src/screens/notifications-intro/index.tsx`                    | screen    |
| `src/screens/notifications-intro/notifications-intro.test.tsx` | test      |

## Tooling and test infrastructure

Build, lint, CI, MSW server, envelope helpers, data factories. `src/api/generated/` is generated by `npm run api:gen` and owned by nobody: never edited by hand.

| File                                                  | Kind  |
| ----------------------------------------------------- | ----- |
| `.env.example`                                        | other |
| `.github/workflows/ci.yml`                            | other |
| `.gitignore`                                          | other |
| `.maestro/app-launch.yaml`                            | e2e   |
| `.nvmrc`                                              | other |
| `.prettierignore`                                     | other |
| `.prettierrc.json`                                    | other |
| `.vscode/extensions.json`                             | other |
| `.vscode/settings.json`                               | other |
| `AGENTS.md`                                           | other |
| `README.md`                                           | other |
| `app.config.test.ts`                                  | test  |
| `app.config.ts`                                       | other |
| `assets/expo.icon/Assets/expo-symbol 2.svg`           | other |
| `assets/expo.icon/Assets/grid.png`                    | other |
| `assets/expo.icon/icon.json`                          | other |
| `assets/illustrations/earn.jpg`                       | other |
| `assets/images/android-icon-background.png`           | other |
| `assets/images/android-icon-foreground.png`           | other |
| `assets/images/android-icon-monochrome.png`           | other |
| `assets/images/favicon.png`                           | other |
| `assets/images/icon.png`                              | other |
| `assets/images/splash-icon.png`                       | other |
| `assets/operators/djamo.png`                          | other |
| `assets/operators/moov.png`                           | other |
| `assets/operators/mtn.png`                            | other |
| `assets/operators/orange.png`                         | other |
| `assets/operators/wave.png`                           | other |
| `assets/quiz/alcohol.png`                             | other |
| `assets/quiz/ambulance.png`                           | other |
| `assets/quiz/car.png`                                 | other |
| `assets/quiz/moto.png`                                | other |
| `assets/quiz/papers.png`                              | other |
| `assets/quiz/phone.png`                               | other |
| `assets/quiz/seat-belt.png`                           | other |
| `assets/quiz/stop.png`                                | other |
| `assets/quiz/tired.png`                               | other |
| `assets/quiz/traffic-light.png`                       | other |
| `assets/road-signs/allumez-feux.png`                  | other |
| `assets/road-signs/animaux-sauvages.png`              | other |
| `assets/road-signs/animaux.png`                       | other |
| `assets/road-signs/arret-bus.png`                     | other |
| `assets/road-signs/arret-interdit.png`                | other |
| `assets/road-signs/autoroute.png`                     | other |
| `assets/road-signs/berge.png`                         | other |
| `assets/road-signs/camions-interdits.png`             | other |
| `assets/road-signs/cassis.png`                        | other |
| `assets/road-signs/cedez-droite.png`                  | other |
| `assets/road-signs/cedez-sens-inverse.png`            | other |
| `assets/road-signs/chute-pierres.png`                 | other |
| `assets/road-signs/circulation-interdite.png`         | other |
| `assets/road-signs/contourner-droite.png`             | other |
| `assets/road-signs/danger.png`                        | other |
| `assets/road-signs/demi-tour-interdit.png`            | other |
| `assets/road-signs/depasser-interdit.png`             | other |
| `assets/road-signs/descente.png`                      | other |
| `assets/road-signs/double-sens.png`                   | other |
| `assets/road-signs/enfants.png`                       | other |
| `assets/road-signs/feux.png`                          | other |
| `assets/road-signs/fin-autoroute.png`                 | other |
| `assets/road-signs/fin-depasser.png`                  | other |
| `assets/road-signs/fin-interdictions.png`             | other |
| `assets/road-signs/fin-vitesse-minimale.png`          | other |
| `assets/road-signs/giratoire.png`                     | other |
| `assets/road-signs/glissante.png`                     | other |
| `assets/road-signs/halte-police.png`                  | other |
| `assets/road-signs/hauteur.png`                       | other |
| `assets/road-signs/impasse.png`                       | other |
| `assets/road-signs/interdit-gauche.png`               | other |
| `assets/road-signs/intersection-prioritaire.png`      | other |
| `assets/road-signs/klaxon-interdit.png`               | other |
| `assets/road-signs/limite-50.png`                     | other |
| `assets/road-signs/moteur-interdit.png`               | other |
| `assets/road-signs/motos-interdites.png`              | other |
| `assets/road-signs/parking-payant.png`                | other |
| `assets/road-signs/parking.png`                       | other |
| `assets/road-signs/passage-niveau.png`                | other |
| `assets/road-signs/passage-pietons.png`               | other |
| `assets/road-signs/pietons-interdits.png`             | other |
| `assets/road-signs/pietons.png`                       | other |
| `assets/road-signs/piste-cyclable.png`                | other |
| `assets/road-signs/pont-mobile.png`                   | other |
| `assets/road-signs/priorite-sens-inverse.png`         | other |
| `assets/road-signs/ralentisseur.png`                  | other |
| `assets/road-signs/retrecie-droite.png`               | other |
| `assets/road-signs/retrecie.png`                      | other |
| `assets/road-signs/sens-interdit.png`                 | other |
| `assets/road-signs/sens-unique.png`                   | other |
| `assets/road-signs/stationnement-interdit.png`        | other |
| `assets/road-signs/taxis.png`                         | other |
| `assets/road-signs/tourner-droite.png`                | other |
| `assets/road-signs/tout-droit-ou-gauche.png`          | other |
| `assets/road-signs/tout-droit.png`                    | other |
| `assets/road-signs/tunnel.png`                        | other |
| `assets/road-signs/vent.png`                          | other |
| `assets/road-signs/virage-droite.png`                 | other |
| `assets/road-signs/virage-gauche.png`                 | other |
| `assets/road-signs/virages.png`                       | other |
| `assets/road-signs/vitesse-conseillee.png`            | other |
| `assets/road-signs/vitesse-minimale.png`              | other |
| `eas.json`                                            | other |
| `eslint.config.js`                                    | other |
| `jest.config.js`                                      | other |
| `jest/environment.js`                                 | other |
| `orval.config.ts`                                     | other |
| `package-lock.json`                                   | other |
| `package.json`                                        | other |
| `src/test/envelope.ts`                                | other |
| `src/test/factories/payment.ts`                       | other |
| `src/test/factories/place.ts`                         | other |
| `src/test/factories/pricing.ts`                       | other |
| `src/test/factories/rental.ts`                        | other |
| `src/test/factories/user.ts`                          | other |
| `src/test/factories/vehicle.ts`                       | other |
| `src/test/handlers/auth.ts`                           | other |
| `src/test/handlers/geo.ts`                            | other |
| `src/test/handlers/index.ts`                          | other |
| `src/test/handlers/payments.ts`                       | other |
| `src/test/handlers/pricing.ts`                        | other |
| `src/test/handlers/rentals.ts`                        | other |
| `src/test/handlers/users.ts`                          | other |
| `src/test/handlers/vehicles.ts`                       | other |
| `src/test/mocks/react-native-firebase-messaging.ts`   | other |
| `src/test/mocks/react-native-firebase-analytics.ts`   | other |
| `src/test/mocks/react-native-firebase-crashlytics.ts` | other |
| `src/test/render.tsx`                                 | other |
| `src/test/routes.tsx`                                 | other |
| `src/test/server.ts`                                  | other |
| `src/test/setup.ts`                                   | other |
| `tsconfig.json`                                       | other |

## Contract notes

- Endpoints left out of the client (`orval.config.ts`): `/v1/*` duplicates, `/admin/*` (goo-admin), `/payments/webhooks/jeko` and `/payments/return` (called by Jeko), `/rentals/sendmessage` and `/rentals/conversation/report` (messaging removed, D-032).
- Errors carry `code` (the API ErrorMessages key); the app matches on `code` only. `openapi.json` does not declare it yet: `src/test/envelope.ts` adds it until the client is regenerated.
- Realtime: the contract keeps the existing socket event `rental_notification`, sent to the private room of the user (« Écart » line 4, F5). The gateway reads the access token in `handshake.auth.token` (goo-api `notifications.gateway.ts`). An event invalidates the queries, never edits the cache.
