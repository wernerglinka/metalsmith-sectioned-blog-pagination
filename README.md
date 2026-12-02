# Metalsmith Sectioned Blog Pagination

Metalsmith plugin that generates the numbered blog landing pages and their pagination metadata for pages built with a
[modular page building paradigm](https://metalsmith-components.netlify.app/).

[![metalsmith: plugin][metalsmith-badge]][metalsmith-url] [![npm: version][npm-badge]][npm-url]
[![license: MIT][license-badge]][license-url] [![coverage][coverage-badge]][coverage-url]
[![ESM][modules-badge]][npm-url]

## Features

- Generates the numbered landing pages (`blog/2.md`, `blog/3.md`, ...) as copies of one main template
- Generates pagination metadata for blog landing pages built with a modular/sectioned page paradigm
- Fills in `pagingParams` on a section marked `hasPagingParams: true`
- Optionally counts posts from a named `@metalsmith/collections` collection
- **ESM-only**, requires Node >= 22. CommonJS projects on Node 22.12 or newer can still load it; the plugin is the `default` property of the loaded module.

## Requirements

- Node.js >= 22.0.0
- Metalsmith 2.5 or newer (the plugin uses `metalsmith.debug`)

## Installation

```
npm install metalsmith-sectioned-blog-pagination
```

## Usage

Pass options to `metalsmith-sectioned-blog-pagination` in `metalsmith.use` :

The plugin must be used before the Markdown, Permalinks and Layouts plugins.

```js
import Metalsmith from 'metalsmith';
import collections from '@metalsmith/collections';
import markdown from '@metalsmith/markdown';
import permalinks from '@metalsmith/permalinks';
import layouts from '@metalsmith/layouts';
import blogPages from 'metalsmith-sectioned-blog-pagination';

Metalsmith(import.meta.dirname)
  .use(collections({
    blog: {
      pattern: "blog/*.md",
      sortBy: "date",
      reverse: true,
      limit: 50,
    },
  }))
  .use(blogPages({
    "pagesPerPage": 12,            // Number of blog posts per page
    "blogDirectory": "blog/",      // Directory containing your blog posts
    "mainTemplate": "blog.md"      // Main blog template file (default: "blog.md")
  }))
  .use(markdown())
  .use(permalinks())
  .use(layouts())
  .build((err) => {
    if (err) throw err;
  });
```

## What the plugin does

The plugin counts the posts, either every file under `blogDirectory` (the main template itself
excluded) or the members of the collection named by `collectionName`. When they fit on one page, or
there are none, it does nothing at all: no pages are created and the main template is left without
paging values. Otherwise it fills in the paging values on the main template, which stays where it is
and serves as page 1, and adds one deep copy of the main template per further page at
`<blogDirectory>/<n>.md` (`blog/2.md`, `blog/3.md`, ...), each with its own paging values. After
Markdown and Permalinks these become `/blog/2/`, `/blog/3/` and so on.

A single page has no pager. That is why the main template gets no paging values when everything
fits on one page: the missing `pagingParams` is the signal for the template to show all posts and
leave the pager out.

The plugin does not select or attach the posts. The template of the section reads the collection and
slices it with `pageStart` and `pageLength`.

The build fails when the main template is missing, when it has no section with
`hasPagingParams: true`, when `collectionName` names a collection that does not exist, or when
`pagesPerPage` is not a positive integer.

## Options

| Option           | Type     | Default     | Description                                                                                                                                                                                                                                                                                                                                                        |
| ---------------- | -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pagesPerPage`   | `number` | `6`         | Number of blog posts to display per page; a positive integer                                                                                                                                                                                                                                                                                                       |
| `blogDirectory`  | `string` | `'blog/'`   | Directory containing blog post files, relative to the Metalsmith source directory. The trailing slash is optional. The generated pages are written here                                                                                                                                                                                                             |
| `mainTemplate`   | `string` | `'blog.md'` | Main blog template file to use as template for pagination                                                                                                                                                                                                                                                                                                          |
| `collectionName` | `string` | none        | Name of a [@metalsmith/collections](https://github.com/metalsmith/collections) collection to count posts from, instead of scanning `blogDirectory`. Use this when the directory holds files that are not collection members (category landing pages, generated pages), which would otherwise inflate the page count. Requires the collections plugin to run first. |

## Section frontmatter

The main template must contain a section marked `hasPagingParams: true`. That is all the frontmatter
needs; the plugin creates a `pagingParams` object on that section and fills it in at build time:

```yaml
sections:
  - sectionType: blog-list
    hasPagingParams: true
```

When more than one page is needed, the section carries:

```yaml
pagingParams:
  numberOfBlogs: 42 # Total posts in the collection
  numberOfPages: 7 # Total pagination pages
  pageLength: 6 # Posts per page (pagesPerPage)
  pageStart: 0 # Index of this page's first post
  pageNumber: 1 # This page's number, 1-indexed
```

Declaring placeholder keys in the frontmatter still works: any of the five keys that already exist
anywhere in the section are updated in place, and only the missing ones are added under
`pagingParams`. (Before v1.4.0 the placeholders were required — a section with only
`hasPagingParams: true` was silently left without paging values.)

## Examples

### Basic Blog Pagination

Create paginated blog pages with 10 posts per page:

```javascript
metalsmith
  .use(
    collections({
      blog: {
        pattern: 'blog/*.md',
        sortBy: 'date',
        reverse: true,
      },
    })
  )
  .use(
    blogPages({
      pagesPerPage: 10,
      blogDirectory: 'blog/',
      mainTemplate: 'blog.md',
    })
  );
```

### Multiple Blog Sections

For sites with multiple blog sections, run the plugin multiple times:

```javascript
metalsmith
  // Tech blog section
  .use(
    collections({
      techBlog: {
        pattern: 'tech/*.md',
        sortBy: 'date',
        reverse: true,
      },
    })
  )
  .use(
    blogPages({
      pagesPerPage: 8,
      blogDirectory: 'tech/',
      mainTemplate: 'tech-blog.md',
    })
  )
  // Personal blog section
  .use(
    collections({
      personalBlog: {
        pattern: 'personal/*.md',
        sortBy: 'date',
        reverse: true,
      },
    })
  )
  .use(
    blogPages({
      pagesPerPage: 5,
      blogDirectory: 'personal/',
      mainTemplate: 'personal-blog.md',
    })
  );
```

### Custom Blog Directory Structure

Use a nested directory structure for your blog:

```javascript
metalsmith.use(
  blogPages({
    pagesPerPage: 15,
    blogDirectory: 'content/articles/',
    mainTemplate: 'articles.md',
  })
);
// This adds content/articles/2.md, content/articles/3.md, etc.
```

During the build process, the plugin will create a set of blog landing pages with the specified
number of blog posts per page, e.g. `/blog/`, `/blog/2/`, `/blog/3/`... In a Nunjucks template,
with `params` set to the section's `pagingParams`, a pager would be constructed like this. The
outer condition leaves the pager out when there is only one page, where `params` is undefined:

<!-- prettier-ignore -->
```html
{% if params and params.numberOfPages > 1 %}
<ul class="blogs-pagination">
  {% for i in range(0, params.numberOfPages) -%}
  <li {% if (i + 1) == params.pageNumber %}class="active"{% endif %}>
    {% if i == 0 %}
    <a href="/blog/">1</a>
    {% else %}
    <a href="/blog/{{ i + 1 }}/">{{ i + 1 }}</a>
    {% endif %}
  </li>
  {%- endfor %}
</ul>
{% endif %}
```

A
[complete template implementation in Nunjucks](https://github.com/wernerglinka/glinka.dev.2024/blob/main/templates/blocks/all-blogs.njk)
for such a blog landing page is available, and here is an example of
[an implementation](https://www.glinka.co/blog/).

### Debug

To enable debug logs, set the `DEBUG` environment variable to
`metalsmith-sectioned-blog-pagination`:

Linux/Mac:

```bash
DEBUG=metalsmith-sectioned-blog-pagination node metalsmith.js
```

Windows:

```
set DEBUG=metalsmith-sectioned-blog-pagination
node metalsmith.js
```

### CLI usage

To use this plugin with the Metalsmith CLI, add `metalsmith-sectioned-blog-pagination` to the
`plugins` key in your `metalsmith.json` file:

```json
{
  "plugins": [
    {
      "metalsmith-sectioned-blog-pagination": {
        "pagesPerPage": 12,
        "blogDirectory": "blog/"
      }
    }
  ]
}
```

## Test Coverage

This project maintains high statement and line coverage for the source code. Coverage is measured
with Node's native test runner (`node --test --experimental-test-coverage`).

## Author

[werner@glinka.co](https://github.com/wernerglinka)

## License

[MIT](LICENSE)

[npm-badge]: https://img.shields.io/npm/v/metalsmith-sectioned-blog-pagination.svg
[npm-url]: https://www.npmjs.com/package/metalsmith-sectioned-blog-pagination
[metalsmith-badge]: https://img.shields.io/badge/metalsmith-plugin-green.svg?longCache=true
[metalsmith-url]: https://metalsmith.io
[license-badge]:
  https://img.shields.io/github/license/wernerglinka/metalsmith-sectioned-blog-pagination
[license-url]: LICENSE
[coverage-badge]: https://img.shields.io/badge/test%20coverage-97%25-brightgreen
[coverage-url]:
  https://github.com/wernerglinka/metalsmith-sectioned-blog-pagination/actions/workflows/test.yml
[modules-badge]: https://img.shields.io/badge/module-ESM-blue
