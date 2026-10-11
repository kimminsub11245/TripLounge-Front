# Diary feed integration

Home and Diaries share `DiaryList` and `DiaryCard`. They accept `DiarySummary[]` and do not fetch data themselves.

`useDiaryFeed(query, source)` handles loading, refresh, errors, retry and cancellation. The default `demoFeed` uses Figma sample photos. It does not represent authenticated user data.

To connect the backend, implement `DiaryFeedSource.list(query, signal)` in a new HTTP adapter and pass it to the hook. Map database snake_case fields to the UI model in that adapter. Keep backend DTO types separate from `DiarySummary`.

The supplied develop backend exposes POST /posts, not a GET list. Agree on list/detail endpoints, pagination, search/sort, author profile, photo URLs, trip date range and like count first. The signup branch is separate and does not expose a login session. Do not invent authentication or a list contract.

ImageSource accepts local samples and remote `{ uri: imageUrl }` values. Author avatar, trip dates and photos have fallbacks when absent. Add cursor pagination to the source and list once the server contract is known.

Header profile navigates to /settings. Notifications are a temporary placeholder. Cards currently display summaries; detail routes and like mutations are not implemented.
