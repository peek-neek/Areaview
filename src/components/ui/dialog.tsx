"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { AnimatePresence, motion } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  backdropMotion,
  dialogMotion,
  fitContentClass,
  FitHeightContext,
  useFitHeight,
  usePresenceOpen,
} from "@/hooks/use-presence-open"
import { XIcon } from "lucide-react"

const DialogOpenContext = React.createContext(false)

function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: DialogPrimitive.Root.Props) {
  const [isOpen, setOpen] = usePresenceOpen(open, defaultOpen, onOpenChange)
  return (
    <DialogOpenContext.Provider value={isOpen}>
      <DialogPrimitive.Root
        data-slot="dialog"
        open={isOpen}
        onOpenChange={setOpen}
        {...props}
      />
    </DialogOpenContext.Provider>
  )
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-neutral-950/40 dark:bg-black/60",
        className
      )}
      // A plain tint, no blur: blurring the page smears each card's edge
      // and shadow into a grey outline.
      render={<motion.div {...backdropMotion} />}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  const open = React.useContext(DialogOpenContext)
  const {
    observe,
    hold,
    height,
    transition: heightTransition,
  } = useFitHeight<HTMLDivElement>()
  return (
    <AnimatePresence>
      {open && (
        <DialogPortal keepMounted>
          <DialogOverlay />
          {/* Scrolls when the dialog is taller than the screen (a phone, a
              short laptop window); the dialog itself keeps its natural size. */}
          <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto overscroll-contain px-4 py-4 sm:py-8">
            <DialogPrimitive.Popup
              data-slot="dialog-content"
              render={
                <motion.div
                  {...dialogMotion}
                  animate={{ ...dialogMotion.animate, height }}
                  transition={{
                    ...dialogMotion.transition,
                    height: heightTransition,
                  }}
                />
              }
              className={cn(
                // Roomy by default: --dialog-pad is the inset the footer bleeds back
                // out of, so a dialog that changes its padding keeps the footer flush.
                "relative my-auto grid w-full shrink-0 gap-5 overflow-hidden bg-popover p-(--dialog-pad) text-sm text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.06)] ring-1 ring-foreground/[0.07] outline-none [--dialog-pad:--spacing(5)] sm:max-w-md sm:[--dialog-pad:--spacing(6)]",
                className
              )}
              {...props}
            >
              <div ref={observe} className={fitContentClass}>
                <FitHeightContext.Provider value={hold}>
                  {children}
                </FitHeightContext.Provider>
              </div>
              {showCloseButton && (
                <DialogPrimitive.Close
                  data-slot="dialog-close"
                  render={
                    <Button
                      variant="ghost"
                      className="absolute top-3 right-3 text-foreground/50 hover:text-foreground"
                      size="icon-sm"
                    />
                  }
                >
                  <XIcon />
                  <span className="sr-only">Close</span>
                </DialogPrimitive.Close>
              )}
            </DialogPrimitive.Popup>
          </DialogPrimitive.Viewport>
        </DialogPortal>
      )}
    </AnimatePresence>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5 pr-8", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-(--dialog-pad) -mb-(--dialog-pad) mt-1 flex flex-col-reverse gap-2 border-t bg-muted/40 px-(--dialog-pad) py-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

/**
 * The icon at the top of a dialog, in a soft halo (two tinted squares).
 * Its colour comes from the text colour: pass e.g. "text-emerald-600", or
 * `tone`. The halo is a ring, so it needs the dialog's padding around it.
 */
const MEDIA_TONES = {
  primary: "text-primary",
  success: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-600 dark:text-amber-400",
  destructive: "text-destructive",
  info: "text-blue-600 dark:text-blue-400",
  neutral: "text-foreground/70",
} as const

function DialogMedia({
  className,
  tone = "primary",
  ...props
}: React.ComponentProps<"div"> & { tone?: keyof typeof MEDIA_TONES }) {
  return (
    <div
      data-slot="dialog-media"
      className={cn(
        "mb-3 ml-1.5 mt-1.5 grid size-10 shrink-0 place-items-center bg-current/12 ring-[6px] ring-current/[0.06] *:[svg]:size-5",
        MEDIA_TONES[tone],
        className
      )}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-lg leading-tight font-semibold tracking-tight",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm leading-relaxed text-pretty text-foreground/60 *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
