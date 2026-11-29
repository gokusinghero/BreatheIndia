import React from "react";

/**
 * Shared dark-surface card container with consistent padding, radius, and border.
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {string} [props.className=""]
 * @param {React.ElementType} [props.as="div"]
 */
export default function SectionCard({ children, className = "", as: Component = "div", ...rest }) {
  return (
    <Component
      className={`p-6 md:p-8 rounded-3xl bg-[#161B19] border border-zinc-800 ${className}`.trim()}
      {...rest}
    >
      {children}
    </Component>
  );
}
