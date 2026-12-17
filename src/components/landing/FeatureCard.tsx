import { Icon, type IconName } from '../ui/Icon'

type FeatureCardProps = { number: number; title: string; text: string; icon: IconName }

export function FeatureCard({ number, title, text, icon }: FeatureCardProps) {
  return <article className="relative rounded-lg border border-[#e7e3df] bg-white p-7"><span className="absolute right-6 top-6 font-mono text-[11px] text-[#96918c]">0{number}</span><div className="inline-grid rounded-lg bg-[#fff0dc] p-2.5 text-[#e97800]"><Icon name={icon} /></div><h3 className="mt-9 text-lg font-semibold">{title}</h3><p className="mt-2 text-[13px] leading-relaxed text-[#66615d]">{text}</p><a className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#e06f00]" href="#how-it-works">Learn more <Icon name="arrow" size={15} /></a></article>
}
