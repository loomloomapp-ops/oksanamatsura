'use client'

import Image from 'next/image'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { ExpertContext } from '@/components/forms/ExpertContext'
import { Close } from '@/components/ui/Icons'
import { Monogram } from '@/components/ui/Panels'
import type { Person } from '@/content/types'
import { EXPERT_PARAM } from '@/lib/links'

export type ModalExpert = Pick<Person, 'id' | 'name' | 'role' | 'image'>

/**
 * Consultation pop-up. Any link to the consultation form (`trigger`, e.g. `/kontakt#formularz`) opens it instead of
 * navigating, except on the page that holds the form itself. Without JavaScript the links still go to that form.
 * Uses the native <dialog>: focus stays inside, Esc closes it, focus returns to the button that opened it.
 * A link from an expert's profile carries `?ekspert=<id>`: the pop-up then shows that expert's photo, name and role, and
 * the form inside starts afresh and sends the lead tagged with them.
 */
export function ConsultModal({ trigger, eyebrow, title, lead, formTitle, closeLabel, aside, expertAsides, experts, expertLabel, children }: {
  trigger: string
  eyebrow: string
  title: string
  lead: string
  formTitle: string
  closeLabel: string
  aside: ReactNode
  /** Contacts shown instead of `aside` when booking with a given expert, keyed by their id. */
  expertAsides?: Record<string, ReactNode>
  experts: ModalExpert[]
  expertLabel: string
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [expertId, setExpertId] = useState<string | null>(null)
  const expert = experts.find((p) => p.id === expertId) ?? null

  useEffect(() => {
    const target = new URL(trigger, location.origin)
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link) return
      const url = new URL(link.href, location.href)
      if (url.origin !== target.origin || url.pathname !== target.pathname || url.hash !== target.hash) return
      if (location.pathname === target.pathname) return
      // Capture phase: cancelling here stops next/link from navigating; the link's own onClick (closing the menu) still runs.
      e.preventDefault()
      setExpertId(url.searchParams.get(EXPERT_PARAM))
      dialog.current?.showModal()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [trigger])

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    const lock = () => document.documentElement.classList.toggle('modal-open', d.open)
    const observer = new MutationObserver(lock)
    observer.observe(d, { attributes: true, attributeFilter: ['open'] })
    d.addEventListener('close', lock)
    return () => {
      observer.disconnect()
      d.removeEventListener('close', lock)
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="consult-modal-title"
      className="modal"
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
    >
      <div className="modal__panel">
        <button type="button" aria-label={closeLabel} onClick={() => dialog.current?.close()} className="modal__close"><Close size={18} /></button>
        <header className="modal__head">
          {expert ? (
            <>
              <p className="t-label eyebrow">{expertLabel}</p>
              <div className="modal__expert">
                <div className="modal__photo">
                  {expert.image.src
                    ? <Image src={expert.image.src} alt={expert.image.alt} fill sizes="200px" className="object-cover" style={{ objectPosition: expert.image.position, transformOrigin: expert.image.position }} />
                    : <Monogram name={expert.name} small />}
                </div>
                <div>
                  <h2 id="consult-modal-title" className="modal__title modal__title--name">{expert.name}</h2>
                  <p className="modal__role">{expert.role}</p>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="t-label eyebrow">{eyebrow}</p>
              <h2 id="consult-modal-title" className="modal__title">{title}</h2>
            </>
          )}
          <p className="modal__lead">{lead}</p>
        </header>
        <div className="modal__form">
          <h3 className="consult__title">{formTitle}</h3>
          {/* A different expert starts the questionnaire afresh. */}
          <ExpertContext value={expert?.id ?? null}>
            <Fragment key={expert?.id ?? 'office'}>{children}</Fragment>
          </ExpertContext>
        </div>
        <div className="modal__reach">{(expert && expertAsides?.[expert.id]) ?? aside}</div>
      </div>
    </dialog>
  )
}
