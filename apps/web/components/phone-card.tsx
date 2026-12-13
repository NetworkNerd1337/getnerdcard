import Image from "next/image";

export function PhoneCard() {
  return (
    <figure className="phone rise mx-auto w-full max-w-[20rem]">
      <div className="phone-notch" aria-hidden="true" />
      <div className="phone-card text-center">
        <Image src="/brand/icon.webp" alt="NerdCard monogram on a sample digital business card" width={96} height={96} sizes="80px" priority className="mx-auto h-20 w-20" />
        <p className="font-display mt-4 text-2xl font-semibold text-[#e7f2fb]">Your name</p>
        <p className="mt-1 text-sm text-cyan-200">Network engineer · Your company</p>
        <p className="mt-3 text-sm leading-6 text-slate-300">One link for the photo, the role, and the ways people reach you.</p>
        <div className="mt-5 grid gap-2">
          <p className="btn btn-ghost text-sm text-[#e7f2fb]">Email</p>
          <p className="btn btn-primary text-sm">Save contact</p>
        </div>
      </div>
      <figcaption className="sr-only">Sample card: your name, a role, and a Save contact button.</figcaption>
    </figure>
  );
}
