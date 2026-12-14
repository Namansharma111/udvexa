# Udvexa API

Base address: `/api/v1`. Every endpoint, with its exact request body, is listed at `/api/docs` (machine-readable at `/api/openapi.json`). This page covers what applies to all of them.

## Responses

```json
{ "success": true, "message": "OK", "data": {}, "meta": { "page": 1, "limit": 20, "total": 11, "totalPages": 1 } }
```

`meta` appears on lists. Errors look like this:

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Some details need correcting.", "details": [{ "field": "mobile", "message": "Enter a 10-digit Indian mobile number" }] } }
```

| Status | Meaning |
| --- | --- |
| 400 | The request cannot be carried out |
| 401 | Not logged in, or the session has ended |
| 403 | Logged in, but without permission |
| 404 | Not found, or not published |
| 409 | Conflicts with something that exists |
| 422 | Validation failed. See `details`. |
| 429 | Too many requests |
| 503 | A service such as image uploads is not set up |

## Lists

All lists accept `page`, `limit` (up to 100) and `q` (search). `/courses` also accepts `category` (a slug) and `isPopular`.

## Authentication

1. `POST /auth/register` or `POST /auth/login` returns an `accessToken`, valid for 15 minutes.
2. Send it as `Authorization: Bearer <accessToken>`.
3. On a 401, call `POST /auth/refresh` for a new one.

The refresh token lasts 30 days and is replaced each time it is used. Reusing an old one ends the session.

| | Website | Mobile app |
| --- | --- | --- |
| Header | none | `X-Client: mobile` |
| Refresh token arrives in | httpOnly cookie | `data.refreshToken` |
| Send it back in | cookie, automatically | body, as `refreshToken` |

## Roles

| Role | Can do |
| --- | --- |
| `student` | Manage their own account and see their own enquiries |
| `faculty` | Also write blog posts and upload images |
| `admin` | Everything under `/admin` |

## Public endpoints

| Method and path | Returns |
| --- | --- |
| `GET /categories`, `GET /categories/:slug` | Course categories |
| `GET /courses`, `GET /courses/:slug` | Courses |
| `GET /blogs`, `GET /blogs/:slug` | Articles |
| `GET /faculty`, `/testimonials`, `/achievements`, `/faqs` | Content lists |
| `GET /site` | Editable website text and contact details |
| `POST /enquiries` | Sends an enquiry (`type`: `enquiry`, `demo` or `contact`) |
| `GET /health` | Service status |

## Admin endpoints

`categories`, `courses`, `faculty`, `testimonials`, `achievements`, `faqs`, `blogs` and `users` share one pattern:

```
GET    /admin/<name>        POST   /admin/<name>
GET    /admin/<name>/:id    PUT    /admin/<name>/:id    DELETE /admin/<name>/:id
```

`PUT` replaces the whole record, so send every field. Also: `GET /admin/stats`, `GET|PATCH|DELETE /admin/enquiries`, `PUT /admin/site`, `POST /admin/uploads`.
