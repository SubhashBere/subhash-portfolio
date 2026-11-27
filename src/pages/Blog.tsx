import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { routes } from '../routes';
import { format } from 'date-fns';

// Load all markdown posts in src/blog/*.md
const posts = import.meta.glob('../blog/*.md', { eager: true, as: 'raw' }) as Record<string, string>;

interface PostMeta {
  title: string;
  date: string;
  slug: string;
  content: string;
}

const metaList: PostMeta[] = Object.entries(posts).map(([path, raw]) => {
  const slug = path.split('/').pop()?.replace('.md', '') ?? '';
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  const front = match ? match[1] : '';
  const title = front.match(/title:\s*(.*)/)?.[1] ?? 'Untitled';
  const date = front.match(/date:\s*(.*)/)?.[1] ?? new Date().toISOString();
  const content = raw.replace(/^---\n[\s\S]*?---\n/, '');
  return { title, date, slug, content };
}).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

export const Blog = () => {
  const location = useLocation();
  return (
    <section className="blog-section" id="blog" aria-labelledby="blog-heading">
      <h2 id="blog-heading" className="section-title">Blog</h2>
      <ul className="blog-list">
        {metaList.map((post) => (
          <li key={post.slug} className="blog-item">
            <Link to={`/blog/${post.slug}`} className="blog-link">
              <time dateTime={post.date}>{format(new Date(post.date), 'PPP')}</time>
              <span className="blog-title">{post.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
