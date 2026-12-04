"use client"

import * as React from "react"
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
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

const AlertDialogOpenContext = React.createContext(false)

function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: AlertDialogPrimitive.Root.Props) {
  const [isOpen, setOpen] = usePresenceOpen(open, defaultOpen, onOpenChange)
  return (
    <AlertDialogOpenContext.Provider value={isOpen}>
      <AlertDialogPrimitive.Root
        data-slot="alert-dialog"
        open={isOpen}
        onOpenChange={setOpen}
        {...props}
      />
    </AlertDialogOpenContext.Provider>
  )
}

function AlertDialogTrigger({ ...props }: AlertDialogPrimitive.Trigger.Props) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  )
}

function AlertDialogPortal({ ...props }: AlertDialogPrimitive.Portal.Props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  )
}

function AlertDialogOverlay({
  className,
  ...props
}: AlertDialogPrimitive.Backdrop.Props) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-overlay"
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

function AlertDialogContent({
  className,
  children,
  size = "default",
  ...props
}: AlertDialogPrimitive.Popup.Props & {
  size?: "default" | "sm"
}) {
  const open = React.useContext(AlertDialogOpenContext)
  const {
    observe,
    hold,
    height,
    transition: heightTransition,
  } = useFitHeight<HTMLDivElement>()
  return (
    <AnimatePresence>
      {open && (
        <AlertDialogPortal keepMounted>
          <AlertDialogOverlay />
          {/* Scrolls when the dialog is taller than the screen; the dialog
              itself keeps its natural size. */}
          <AlertDialogPrimitive.Viewport className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto overscroll-contain px-4 py-4 sm:py-8">
            <AlertDialogPrimitive.Popup
              data-slot="alert-dialog-content"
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
              data-size={size}
              className={cn(
                "group/alert-dialog-content relative my-auto grid w-full shrink-0 gap-5 overflow-hidden bg-popover p-(--dialog-pad) text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.06)] ring-1 ring-foreground/[0.07] outline-none [--dialog-pad:--spacing(5)] data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-md sm:[--dialog-pad:--spacing(6)]",
                className
              )}
              {...props}
            >
              <div ref={observe} className={fitContentClass}>
                <FitHeightContext.Provider value={hold}>
                  {children}
                </FitHeightContext.Provider>
              </div>
            </AlertDialogPrimitive.Popup>
          </AlertDialogPrimitive.Viewport>
        </AlertDialogPortal>
      )}
    </AnimatePresence>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "flex flex-col items-center gap-1.5 text-center group-data-[size=default]/alert-dialog-content:items-start group-data-[size=default]/alert-dialog-content:text-left",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "-mx-(--dialog-pad) -mb-(--dialog-pad) mt-1 flex flex-col-reverse gap-2 border-t bg-muted/40 px-(--dialog-pad) py-4 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogMedia({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        // A soft halo around the icon (a ring in the icon's colour): colour it
        // with a text colour, e.g. "text-destructive".
        "mb-3 ml-1.5 mt-1.5 inline-flex size-10 shrink-0 items-center justify-center bg-current/12 text-foreground/70 ring-[6px] ring-current/[0.06] *:[svg:not([class*='size-'])]:size-5",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "font-heading text-lg leading-tight font-semibold tracking-tight",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(
        "text-sm leading-relaxed text-pretty text-foreground/60 *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="alert-dialog-action"
      className={cn(className)}
      {...props}
    />
  )
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: AlertDialogPrimitive.Close.Props &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      className={cn(className)}
      render={<Button variant={variant} size={size} />}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
