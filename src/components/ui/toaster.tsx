"use client"

import * as React from "react"
import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Copy, Check } from "lucide-react"

export function Toaster() {
  const { toasts } = useToast()
  const [copiedStates, setCopiedStates] = React.useState<Record<string, boolean>>({});


  const handleCopy = (id: string, title?: React.ReactNode, description?: React.ReactNode) => {
    const titleText = typeof title === 'string' ? title : '';
    const descriptionText = typeof description === 'string' ? description : '';
    const textToCopy = [titleText, descriptionText].filter(Boolean).join('\n');
    
    if (textToCopy) {
        navigator.clipboard.writeText(textToCopy);
        setCopiedStates(prev => ({...prev, [id]: true}));
        setTimeout(() => {
            setCopiedStates(prev => ({...prev, [id]: false}));
        }, 2000);
    }
  };

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        const hasContentToCopy = (typeof title === 'string' && title) || (typeof description === 'string' && description);
        
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            <div className="flex items-center gap-2">
                {action}
                {hasContentToCopy && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-auto"
                        onClick={() => handleCopy(id, title, description)}
                    >
                        {copiedStates[id] ? (
                            <Check className="h-4 w-4 text-green-500" />
                        ) : (
                            <Copy className="h-4 w-4" />
                        )}
                        <span className="sr-only">Copier le message</span>
                    </Button>
                )}
                <ToastClose />
            </div>
          </Toast>
        )
      })}
      <ToastViewport className="sm:top-0 sm:flex-col sm:items-center" />
    </ToastProvider>
  )
}
