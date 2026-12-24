<template>
	<nav><RouterLink to="/">Home</RouterLink> <RouterLink to="/about">About</RouterLink> <RouterLink to="/chair">Chair</RouterLink> <RouterLink to="/en/guide">Guide</RouterLink> <RouterLink to="/es/guide">Guía</RouterLink> <RouterLink to="/blog/hello">Hello</RouterLink> <RouterLink to="/blog/chairs">Chairs</RouterLink> <RouterLink to="/blog/secret">Draft</RouterLink> </nav>
	<RouterView :key="$route.path" />
</template>
