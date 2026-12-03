<script lang="ts">
    let {
        size  = 48,
        label,
        class: class_name,
    }: {
        size?:  number
        label?: string
        class?: string
    } = $props()
</script>



<svg
    width       = { size }
    height      = { size }
    viewBox     = "0 0 24 24"
    fill        = "currentColor"
    fill-rule   = "evenodd"
    class       = {[ class_name ]}
    role        = { label !== undefined ? "img" : undefined }
    aria-label  = { label }
    aria-hidden = { label !== undefined ? undefined : "true" }
>
    <path d="M13.63 22.08 13.57 5.2l-1.14-1.21V1.92l3.44 3.2v14.24"/>
    <path d="M16.73 19.45V8.75l2.27.86v9l-1.53 1.75-2.07.93M19.87 13.59l2.13.63v2.85l-2.13 1.54v-.31zM10.37 22.08l.06-16.88 1.14-1.21V1.92l-3.43 3.2v14.24"/>
    <path d="M7.27 19.45V8.75L5 9.61v9l1.53 1.75 2.07.93M4.13 13.59 2 14.22v2.85l2.13 1.54v-.31z"/>
</svg>
