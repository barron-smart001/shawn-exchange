import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }

export function Button({ children, className = '', ...props }: ButtonProps) {
  return <button className={`inline-flex items-center gap-2 rounded-lg bg-[#161616] px-5 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#f58212] hover:text-[#161616] ${className}`} {...props}>{children}</button>
}
