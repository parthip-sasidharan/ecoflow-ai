import Link from "next/link";

const links = [
  { label: "Solutions", href: "#" },
  { label: "How it Works", href: "#" },
  { label: "About Us", href: "#" },
  { label: "Contact", href: "#" },
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#F6F5EF] border-t border-slate-200/60 py-10 px-8">
      <div className="container mx-auto max-w-6xl flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10 text-sm font-semibold text-[#047857]">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="hover:text-emerald-600 transition-colors"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </footer>
  );
}
